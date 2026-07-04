export default async function teardown() {
  const url = process.env.DATABASE_URL;
  if (!url) return;

  try {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url });

    await pool.query('BEGIN');
    await pool.query('DELETE FROM reviews');
    await pool.query('DELETE FROM order_items');
    await pool.query('DELETE FROM orders');
    await pool.query('DELETE FROM cart_items');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM categories');
    await pool.query('DELETE FROM users');
    await pool.query('COMMIT');
    await pool.end();

    console.log('Test data cleaned up successfully');
  } catch (error) {
    console.error('Error cleaning up test data:', error);
  }
}
