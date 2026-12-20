// Shown instead of the site while the Firebase or Cloudinary settings are missing.
export default function SetupScreen({ missing }) {
  return (
    <main className="setup">
      <div className="setup__card">
        <img src="/img/logo.webp" alt="" width="64" height="64" />
        <h1>Almost ready</h1>
        <p>The site needs its Firebase and Cloudinary settings. Copy <code>.env.example</code> to <code>.env</code>, fill in these values, then restart <code>npm run dev</code>:</p>
        <ul>{missing.map((name) => <li key={name}><code>{name}</code></li>)}</ul>
        <p>On Cloudflare Pages, add the same names under Settings → Variables and Secrets, then deploy again.</p>
      </div>
    </main>
  );
}
