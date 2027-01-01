// Prisma stores UTC timestamps. A session belongs to its first day in Vietnam,
// even if a later COD payment completes the funnel on another day.
export function loadFunnel(tx) {
  return tx.$executeRaw`
    INSERT INTO agg_funnel_daily
      (date, category_id, utm_source, skin_type, took_quiz, page_views, product_views,
       quiz_starts, quiz_completions, add_to_carts, checkouts, purchases)
    WITH sessions AS (
      SELECT e.session_id, DATE(MIN(e.created_at) + INTERVAL 7 HOUR) AS local_day,
        COALESCE(NULLIF(LOWER(TRIM(MAX(e.utm_source))), ''), 'direct') AS channel,
        COALESCE(MAX(u.skin_type), MAX(q.skin_type), 'UNKNOWN') AS skin,
        MAX(e.event_name = 'page_view') AS viewed,
        MAX(e.event_name = 'product_view') AS product_viewed,
        MAX(e.event_name = 'quiz_start') AS started,
        MAX(e.event_name = 'quiz_complete') AS completed,
        MAX(e.event_name = 'add_to_cart') AS cart,
        MAX(e.event_name = 'begin_checkout') AS checkout,
        MAX(e.event_name = 'purchase') AS purchased
      FROM events e
      LEFT JOIN users u ON u.id = e.user_id
      LEFT JOIN quiz_results q ON q.session_id = e.session_id AND e.event_name = 'quiz_complete'
      GROUP BY e.session_id
    ), product_categories AS (
      SELECT id AS product_id, category_id FROM products
      UNION ALL
      SELECT p.id, c.parent_id FROM products p JOIN categories c ON c.id = p.category_id
      WHERE c.parent_id IS NOT NULL
    ), categories AS (
      SELECT session_id, 0 AS category_id, product_viewed, cart FROM sessions
      UNION ALL
      SELECT e.session_id, p.category_id, MAX(e.event_name = 'product_view'), MAX(e.event_name = 'add_to_cart')
      FROM events e JOIN product_categories p ON p.product_id = e.product_id
      GROUP BY e.session_id, p.category_id
    )
    SELECT s.local_day, c.category_id, s.channel, s.skin, s.completed,
      SUM(s.viewed), SUM(c.product_viewed), SUM(s.started), SUM(s.completed),
      SUM(c.cart), SUM(s.checkout), SUM(s.purchased)
    FROM sessions s JOIN categories c ON c.session_id = s.session_id
    GROUP BY s.local_day, c.category_id, s.channel, s.skin, s.completed`;
}

export function loadSecurity(tx) {
  return tx.$executeRaw`
    INSERT INTO agg_security_daily
      (date, hour, login_attempts, failed_logins, payment_attempts, failed_payments,
       invalid_signatures, order_count, cancelled_orders, voucher_attempts, failed_vouchers)
    WITH activity AS (
      SELECT created_at AS ts, 'login' AS kind, NOT success AS failed, 0 AS invalid_sig FROM login_attempts
      UNION ALL
      SELECT created_at, 'payment', status = 'FAILED', COALESCE(signature_valid = 0, 0) FROM payments
      UNION ALL
      SELECT created_at, 'order', 0, 0 FROM orders
      UNION ALL
      SELECT COALESCE(cancelled_at, created_at), 'cancel', 0, 0 FROM orders WHERE status = 'CANCELLED'
      UNION ALL
      SELECT created_at, 'voucher', COALESCE(props->>'$.success' = 'false', 0), 0
      FROM events WHERE event_name = 'apply_voucher'
    )
    SELECT DATE(ts + INTERVAL 7 HOUR), HOUR(ts + INTERVAL 7 HOUR),
      SUM(kind = 'login'), SUM(kind = 'login' AND failed),
      SUM(kind = 'payment'), SUM(kind = 'payment' AND failed), SUM(invalid_sig),
      SUM(kind = 'order'), SUM(kind = 'cancel'),
      SUM(kind = 'voucher'), SUM(kind = 'voucher' AND failed)
    FROM activity GROUP BY DATE(ts + INTERVAL 7 HOUR), HOUR(ts + INTERVAL 7 HOUR)`;
}
