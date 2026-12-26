// Every deploy returned here was tested from a checkout that includes the remote release branch.
export async function verifyAndPushReport(git, branch, verify) {
  const ref = "refs/heads/" + branch;
  for (;;) {
    await git(["fetch", "origin", branch]);
    try {
      await git(["rebase", "origin/" + branch]);
    } catch (error) {
      await git(["rebase", "--abort"]).catch(() => {});
      throw error;
    }
    const head = (await git(["rev-parse", "HEAD"])).trim();
    const deploy = await verify();
    try {
      await git(["push", "origin", "HEAD:" + ref]);
    } catch (error) {
      if (
        /\[rejected\].*\((?:non-fast-forward|fetch first)\)/i.test(
          String(error.stderr),
        )
      )
        continue;
      throw error;
    }
    const upstream = await git(["ls-remote", "origin", ref]);
    if (upstream.trim().split(/\s+/)[0] === head) return deploy;
  }
}
