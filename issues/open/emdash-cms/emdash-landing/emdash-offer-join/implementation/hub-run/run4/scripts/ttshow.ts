// ad hoc: poll a url until it answers 200 (or deadline), print the elapsed time. Args: <url> [deadlineSec]
const [url, deadlineArg] = process.argv.slice(2);
const deadline = Date.now() + Number(deadlineArg ?? "600") * 1000;
const started = Date.now();
let last = "none";
for (;;) {
  try {
    const res = await fetch(url as string, { redirect: "manual" });
    await res.arrayBuffer();
    last = String(res.status);
    if (res.status === 200) {
      console.log(JSON.stringify({ url, first200_after_seconds: Math.round((Date.now() - started) / 1000) }));
      process.exit(0);
    }
  } catch (e) {
    last = "error " + (e instanceof Error ? e.message : String(e));
  }
  if (Date.now() > deadline) {
    console.log(JSON.stringify({ url, timed_out: true, last }));
    process.exit(1);
  }
  await Bun.sleep(5000);
}
