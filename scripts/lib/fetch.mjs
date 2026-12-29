// One way to read a live source. A dropped connection is tried again; an answer, even an error, is final.
export async function request(url, { timeout = 30000, ...options } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
    } catch (error) {
      if (attempt === 3) throw new Error([error.message, error.cause?.code].filter(Boolean).join(" "));
      await new Promise((done) => setTimeout(done, attempt * 2000));
    }
  }
}
