/* Kết nối Supabase (dùng chung project vuonxanh-inbox, dữ liệu nằm riêng ở schema "khoibep").
   Khoá này là khoá công khai (anon) — chỉ gọi được 3 hàm kb_login, kb_pull, kb_push, và các hàm đều đòi mã PIN đúng. */
window.KB_CONFIG = {
  url: 'https://wcpqfcqceewybftiedcb.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjcHFmY3FjZWV3eWJmdGllZGNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwNDcxMDUsImV4cCI6MjEwMjYyMzEwNX0.DeiHCRaXsTC6_x-GQE_GY33Yn4P0WVFIOS5lpm73IZM'
};
