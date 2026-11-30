async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error(
      "GAGAL (konfigurasi NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum lengkap)"
    );
    process.exitCode = 1;
    return;
  }

  const healthUrl = `${supabaseUrl.replace(/\/$/, "")}/auth/v1/health`;

  try {
    const response = await fetch(healthUrl, {
      headers: {
        apikey: supabaseKey,
      },
    });

    if (response.ok) {
      console.log(`OK (${response.status})`);
      process.exitCode = 0;
      return;
    }

    console.error(`GAGAL (${response.status})`);
    process.exitCode = 1;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Kesalahan tidak diketahui";
    console.error(`GAGAL (0): ${message}`);
    process.exitCode = 1;
  }
}

void main();
