<?php
/**
 * Plugin Name: Verta Dashboard
 * Description: Embeds the Verta dashboard in wp-admin and securely links each WordPress user to Amazon SP-API.
 * Version: 1.0.0
 * Requires PHP: 7.4
 */

if (!defined('ABSPATH')) {
    exit;
}

final class Verta_Dashboard_Plugin
{
    const REST_NAMESPACE = 'verta/v1';
    const PAGE_SLUG = 'verta-dashboard';
    const TABLE_SUFFIX = 'verta_amazon_accounts';

    public static function init()
    {
        add_action('admin_menu', array(__CLASS__, 'register_admin_page'));
        add_action('admin_enqueue_scripts', array(__CLASS__, 'enqueue_admin_assets'));
        add_action('admin_init', array(__CLASS__, 'set_referrer_policy'));
        add_action('rest_api_init', array(__CLASS__, 'register_rest_routes'));
    }

    public static function activate()
    {
        global $wpdb;

        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        $table = self::table_name();
        $collation = $wpdb->get_charset_collate();
        $sql = "CREATE TABLE {$table} (
            user_id bigint(20) unsigned NOT NULL,
            seller_id varchar(255) NOT NULL,
            region varchar(8) NOT NULL,
            refresh_token longtext NOT NULL,
            connected_at datetime NOT NULL,
            PRIMARY KEY  (user_id)
        ) {$collation};";

        dbDelta($sql);
    }

    public static function register_admin_page()
    {
        add_menu_page(
            'Verta Dashboard',
            'Verta Dashboard',
            'read',
            self::PAGE_SLUG,
            array(__CLASS__, 'render_admin_page'),
            'dashicons-chart-area',
            3
        );
    }

    public static function render_admin_page()
    {
        echo '<div class="wrap"><div id="root"></div></div>';
    }

    public static function set_referrer_policy()
    {
        if (isset($_GET['page']) && is_string($_GET['page']) && sanitize_key(wp_unslash($_GET['page'])) === self::PAGE_SLUG) {
            header('Referrer-Policy: no-referrer');
        }
    }

    public static function enqueue_admin_assets($hook)
    {
        if ($hook !== 'toplevel_page_' . self::PAGE_SLUG) {
            return;
        }

        $manifest_path = plugin_dir_path(__FILE__) . 'dist/.vite/manifest.json';
        if (!is_readable($manifest_path)) {
            add_action('admin_notices', array(__CLASS__, 'render_missing_build_notice'));
            return;
        }

        $manifest = json_decode(file_get_contents($manifest_path), true);
        $entry = isset($manifest['index.html']) ? $manifest['index.html'] : null;
        if (!is_array($entry) || empty($entry['file'])) {
            add_action('admin_notices', array(__CLASS__, 'render_missing_build_notice'));
            return;
        }

        $handle = 'verta-dashboard-app';
        $dist_path = plugin_dir_path(__FILE__) . 'dist/';
        $dist_url = plugin_dir_url(__FILE__) . 'dist/';
        $script_path = $dist_path . $entry['file'];
        wp_enqueue_script(
            $handle,
            $dist_url . $entry['file'],
            array(),
            is_readable($script_path) ? (string) filemtime($script_path) : null,
            true
        );

        if (!empty($entry['css']) && is_array($entry['css'])) {
            foreach ($entry['css'] as $index => $stylesheet) {
                $style_path = $dist_path . $stylesheet;
                wp_enqueue_style(
                    'verta-dashboard-style-' . $index,
                    $dist_url . $stylesheet,
                    array(),
                    is_readable($style_path) ? (string) filemtime($style_path) : null
                );
            }
        }

        wp_localize_script($handle, 'vertaAmazon', array(
            'restUrl' => trailingslashit(rest_url(self::REST_NAMESPACE)),
            'nonce' => wp_create_nonce('wp_rest'),
            'configured' => self::is_amazon_configured(),
        ));

        add_filter('script_loader_tag', array(__CLASS__, 'set_module_script_type'), 10, 3);
    }

    public static function render_missing_build_notice()
    {
        echo '<div class="notice notice-error"><p>';
        echo esc_html__('Verta Dashboard dosyaları bulunamadı. Projede npm run build çalıştırıp wordpress-plugin/verta-dashboard klasörünü yeniden yükleyin.', 'verta-dashboard');
        echo '</p></div>';
    }

    public static function set_module_script_type($tag, $handle, $src)
    {
        if ($handle !== 'verta-dashboard-app') {
            return $tag;
        }

        $tag = preg_replace('/\s+type=(["\']).*?\1/', '', $tag, 1);
        return str_replace('<script ', '<script type="module" ', $tag);
    }

    public static function register_rest_routes()
    {
        register_rest_route(self::REST_NAMESPACE, '/amazon/status', array(
            'methods' => WP_REST_Server::READABLE,
            'callback' => array(__CLASS__, 'get_connection_status'),
            'permission_callback' => array(__CLASS__, 'current_user_can_connect'),
        ));

        register_rest_route(self::REST_NAMESPACE, '/amazon/connect', array(
            'methods' => WP_REST_Server::CREATABLE,
            'callback' => array(__CLASS__, 'start_connection'),
            'permission_callback' => array(__CLASS__, 'current_user_can_connect'),
        ));

        register_rest_route(self::REST_NAMESPACE, '/amazon/disconnect', array(
            'methods' => WP_REST_Server::DELETABLE,
            'callback' => array(__CLASS__, 'disconnect_account'),
            'permission_callback' => array(__CLASS__, 'current_user_can_connect'),
        ));

        register_rest_route(self::REST_NAMESPACE, '/amazon/login', array(
            'methods' => WP_REST_Server::READABLE,
            'callback' => array(__CLASS__, 'continue_amazon_authorization'),
            'permission_callback' => '__return_true',
        ));

        register_rest_route(self::REST_NAMESPACE, '/amazon/callback', array(
            'methods' => WP_REST_Server::READABLE,
            'callback' => array(__CLASS__, 'complete_connection'),
            'permission_callback' => '__return_true',
        ));
    }

    public static function current_user_can_connect()
    {
        return is_user_logged_in() && current_user_can('read');
    }

    public static function get_connection_status()
    {
        global $wpdb;

        $row = $wpdb->get_row(
            $wpdb->prepare(
                'SELECT seller_id, region, connected_at FROM ' . self::table_name() . ' WHERE user_id = %d',
                get_current_user_id()
            ),
            ARRAY_A
        );

        if (!$row) {
            return rest_ensure_response(array('connected' => false));
        }

        return rest_ensure_response(array(
            'connected' => true,
            'sellerId' => $row['seller_id'],
            'region' => $row['region'],
            'connectedAt' => $row['connected_at'],
        ));
    }

    public static function start_connection(WP_REST_Request $request)
    {
        if (!self::is_amazon_configured()) {
            return new WP_Error('verta_amazon_not_configured', 'Amazon uygulama bilgileri sunucuda yapılandırılmamış.', array('status' => 503));
        }

        $redirect_uri = self::callback_url();
        if (wp_parse_url($redirect_uri, PHP_URL_SCHEME) !== 'https') {
            return new WP_Error('verta_amazon_https_required', 'Amazon bağlantısı için WordPress sitesi HTTPS üzerinden çalışmalıdır.', array('status' => 400));
        }

        $region = sanitize_key(self::text_param($request, 'region'));
        $authorization_hosts = array(
            'tr' => 'https://sellercentral.amazon.com.tr/apps/authorize/consent',
            'eu' => 'https://sellercentral-europe.amazon.com/apps/authorize/consent',
            'na' => 'https://sellercentral.amazon.com/apps/authorize/consent',
            'jp' => 'https://sellercentral.amazon.co.jp/apps/authorize/consent',
            'sg' => 'https://sellercentral.amazon.sg/apps/authorize/consent',
            'au' => 'https://sellercentral.amazon.com.au/apps/authorize/consent',
        );
        if (!isset($authorization_hosts[$region])) {
            return new WP_Error('verta_amazon_region_invalid', 'Geçersiz Amazon bölgesi seçildi.', array('status' => 400));
        }

        try {
            $state = bin2hex(random_bytes(32));
        } catch (Exception $exception) {
            return new WP_Error('verta_amazon_state_failed', 'Güvenli bağlantı başlatılamadı.', array('status' => 500));
        }

        set_transient(self::state_key($state), array(
            'user_id' => get_current_user_id(),
            'region' => $region,
            'phase' => 'login',
        ), 10 * MINUTE_IN_SECONDS);

        $query = array(
            'application_id' => VERTA_AMAZON_APPLICATION_ID,
            'state' => $state,
        );
        if (defined('VERTA_AMAZON_DRAFT') && VERTA_AMAZON_DRAFT) {
            $query['version'] = 'beta';
        }

        return rest_ensure_response(array(
            'authorizationUrl' => add_query_arg($query, $authorization_hosts[$region]),
        ));
    }

    public static function continue_amazon_authorization(WP_REST_Request $request)
    {
        self::set_oauth_response_headers();
        $state = self::text_param($request, 'state');
        if (!$state || !preg_match('/^[a-f0-9]{64}$/', $state)) {
            self::redirect_to_dashboard('error');
        }

        $state_key = self::state_key($state);
        $pending = get_transient($state_key);
        if (!is_array($pending) || empty($pending['user_id']) || empty($pending['region']) || !isset($pending['phase']) || $pending['phase'] !== 'login') {
            self::redirect_to_dashboard('error');
        }

        if (!is_user_logged_in()) {
            auth_redirect();
            exit;
        }

        delete_transient($state_key);
        if (get_current_user_id() !== absint($pending['user_id'])) {
            self::redirect_to_dashboard('error');
        }

        $amazon_callback_uri = esc_url_raw(self::text_param($request, 'amazon_callback_uri'));
        $amazon_state = self::text_param($request, 'amazon_state');
        $seller_id = self::text_param($request, 'selling_partner_id');
        if (!$amazon_state || !$seller_id || !self::is_valid_amazon_callback_uri($amazon_callback_uri)) {
            self::redirect_to_dashboard('error');
        }

        try {
            $callback_state = bin2hex(random_bytes(32));
        } catch (Exception $exception) {
            self::redirect_to_dashboard('error');
        }

        set_transient(self::state_key($callback_state), array(
            'user_id' => absint($pending['user_id']),
            'region' => sanitize_key($pending['region']),
            'seller_id' => $seller_id,
            'phase' => 'callback',
        ), 10 * MINUTE_IN_SECONDS);

        $callback_query = array(
            'redirect_uri' => self::callback_url(),
            'amazon_state' => $amazon_state,
            'state' => $callback_state,
        );
        if (defined('VERTA_AMAZON_DRAFT') && VERTA_AMAZON_DRAFT) {
            $callback_query['version'] = 'beta';
        }

        wp_redirect(add_query_arg($callback_query, $amazon_callback_uri), 302, 'Verta Amazon Authorization');
        exit;
    }

    public static function complete_connection(WP_REST_Request $request)
    {
        self::set_oauth_response_headers();
        $state = self::text_param($request, 'state');
        if (!$state || !preg_match('/^[a-f0-9]{64}$/', $state)) {
            self::redirect_to_dashboard('error');
        }

        $state_key = self::state_key($state);
        $pending = get_transient($state_key);
        delete_transient($state_key);
        if (!is_array($pending) || empty($pending['user_id']) || empty($pending['region']) || !isset($pending['phase']) || $pending['phase'] !== 'callback') {
            self::redirect_to_dashboard('error');
        }

        if (self::text_param($request, 'error') || !self::is_amazon_configured()) {
            self::redirect_to_dashboard('error');
        }

        $authorization_code = self::text_param($request, 'spapi_oauth_code');
        $seller_id = self::text_param($request, 'selling_partner_id');
        if (!$authorization_code || !$seller_id || empty($pending['seller_id']) || !hash_equals($pending['seller_id'], $seller_id)) {
            self::redirect_to_dashboard('error');
        }

        $response = wp_remote_post('https://api.amazon.com/auth/o2/token', array(
            'timeout' => 20,
            'headers' => array('Content-Type' => 'application/x-www-form-urlencoded;charset=UTF-8'),
            'body' => array(
                'grant_type' => 'authorization_code',
                'code' => $authorization_code,
                'redirect_uri' => self::callback_url(),
                'client_id' => VERTA_AMAZON_LWA_CLIENT_ID,
                'client_secret' => VERTA_AMAZON_LWA_CLIENT_SECRET,
            ),
        ));

        if (is_wp_error($response) || wp_remote_retrieve_response_code($response) < 200 || wp_remote_retrieve_response_code($response) >= 300) {
            self::redirect_to_dashboard('error');
        }

        $token_data = json_decode(wp_remote_retrieve_body($response), true);
        if (!is_array($token_data) || empty($token_data['refresh_token'])) {
            self::redirect_to_dashboard('error');
        }

        $encrypted_token = self::encrypt_refresh_token($token_data['refresh_token']);
        if (is_wp_error($encrypted_token)) {
            self::redirect_to_dashboard('error');
        }

        global $wpdb;
        $saved = $wpdb->replace(
            self::table_name(),
            array(
                'user_id' => absint($pending['user_id']),
                'seller_id' => $seller_id,
                'region' => sanitize_key($pending['region']),
                'refresh_token' => $encrypted_token,
                'connected_at' => current_time('mysql', true),
            ),
            array('%d', '%s', '%s', '%s', '%s')
        );

        self::redirect_to_dashboard($saved ? 'connected' : 'error');
    }

    public static function disconnect_account()
    {
        global $wpdb;

        $deleted = $wpdb->delete(
            self::table_name(),
            array('user_id' => get_current_user_id()),
            array('%d')
        );
        if ($deleted === false) {
            return new WP_Error('verta_amazon_disconnect_failed', 'Amazon bağlantısı kaldırılamadı.', array('status' => 500));
        }

        return rest_ensure_response(array('connected' => false));
    }

    private static function is_amazon_configured()
    {
        return defined('VERTA_AMAZON_APPLICATION_ID')
            && defined('VERTA_AMAZON_LWA_CLIENT_ID')
            && defined('VERTA_AMAZON_LWA_CLIENT_SECRET')
            && defined('VERTA_AMAZON_TOKEN_KEY')
            && VERTA_AMAZON_APPLICATION_ID
            && VERTA_AMAZON_LWA_CLIENT_ID
            && VERTA_AMAZON_LWA_CLIENT_SECRET
            && VERTA_AMAZON_TOKEN_KEY;
    }

    private static function callback_url()
    {
        return rest_url(self::REST_NAMESPACE . '/amazon/callback');
    }

    private static function set_oauth_response_headers()
    {
        nocache_headers();
        header('Referrer-Policy: no-referrer');
    }

    private static function text_param(WP_REST_Request $request, $key)
    {
        $value = $request->get_param($key);
        return is_string($value) ? sanitize_text_field($value) : '';
    }

    private static function is_valid_amazon_callback_uri($uri)
    {
        $parts = wp_parse_url($uri);
        if (!is_array($parts)
            || empty($parts['scheme'])
            || $parts['scheme'] !== 'https'
            || empty($parts['host'])
            || empty($parts['path'])
            || isset($parts['user'])
            || isset($parts['pass'])
            || isset($parts['port'])) {
            return false;
        }

        $host = strtolower($parts['host']);
        $path = '/apps/authorize/confirm/' . VERTA_AMAZON_APPLICATION_ID;
        return $host === 'amazon.com' && untrailingslashit($parts['path']) === $path;
    }

    private static function table_name()
    {
        global $wpdb;
        return $wpdb->prefix . self::TABLE_SUFFIX;
    }

    private static function state_key($state)
    {
        return 'verta_amazon_oauth_' . hash('sha256', $state);
    }

    private static function encrypt_refresh_token($token)
    {
        if (!function_exists('openssl_encrypt')) {
            return new WP_Error('verta_amazon_encryption_unavailable', 'Sunucuda güvenli token şifreleme desteği yok.');
        }

        try {
            $iv = random_bytes(12);
        } catch (Exception $exception) {
            return new WP_Error('verta_amazon_encryption_failed', 'Token güvenli şekilde saklanamadı.');
        }

        $tag = '';
        $ciphertext = openssl_encrypt(
            $token,
            'aes-256-gcm',
            self::encryption_key(),
            OPENSSL_RAW_DATA,
            $iv,
            $tag
        );
        if ($ciphertext === false) {
            return new WP_Error('verta_amazon_encryption_failed', 'Token güvenli şekilde saklanamadı.');
        }

        return base64_encode($iv . $tag . $ciphertext);
    }

    private static function encryption_key()
    {
        return hash('sha256', VERTA_AMAZON_TOKEN_KEY, true);
    }

    private static function redirect_to_dashboard($result)
    {
        wp_safe_redirect(add_query_arg(
            array(
                'page' => self::PAGE_SLUG,
                'amazon' => $result,
            ),
            admin_url('admin.php')
        ));
        exit;
    }
}

register_activation_hook(__FILE__, array('Verta_Dashboard_Plugin', 'activate'));
Verta_Dashboard_Plugin::init();
