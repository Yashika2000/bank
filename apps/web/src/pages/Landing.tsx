import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="landing-page">
      <a className="skip-link" href="#landing-main">Skip to content</a>
      <header className="landing-header">
        <div className="landing-nav">
          <Link to="/" className="logo"><span className="logo-mark" aria-hidden="true" />Shinrai Bank</Link>
          <nav aria-label="Explore Shinrai"><a href="#why-shinrai">Why Shinrai</a><a href="#how-it-works">How it works</a></nav>
          <div className="landing-auth"><Link to="/login" className="landing-login">Log in</Link><Link to="/open-account" className="btn btn-primary">Sign up <span aria-hidden="true">↗</span></Link></div>
        </div>
      </header>
      <main id="landing-main">
        <section className="landing-hero landing-container" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="hero-dot" aria-hidden="true" /> A FRESH PERSPECTIVE ON EVERYDAY BANKING</p>
            <h1 id="hero-title">Your money.<br />A little <span>clearer.</span></h1>
            <p className="hero-description">Less searching. More understanding. Meet a simpler place to check your balance, send money, and keep track of your day.</p>
            <div className="hero-actions"><Link to="/open-account" className="btn btn-primary">Open a demo account <span aria-hidden="true">→</span></Link><Link to="/login" className="hero-login">Already have an account? Log in</Link></div>
            <p className="hero-demo-note">A banking demo with practice money. Start with ¥10,000 in demo funds.</p>
            <div className="hero-values"><span>Clear by design</span><span>Easy to navigate</span><span>Made for your everyday</span></div>
          </div>
          <div className="hero-visual">
            <div className="hero-orbit" aria-hidden="true" />
            <div className="landing-preview" aria-label="Illustrative demo account preview">
              <div className="preview-heading"><span className="logo"><span className="logo-mark" aria-hidden="true" />Shinrai</span><span className="demo-badge">Demo preview</span></div>
              <p className="preview-welcome">Good morning, Aiko</p>
              <div className="preview-balance"><div className="balance-top"><span>Available balance</span><span className="balance-bank">SHINRAI</span></div><p>¥8,000<span>JPY</span></p><span className="small">Ordinary deposit account</span></div>
              <div className="preview-action-row" aria-hidden="true"><span>↗ <strong>Transfer</strong></span><span>≡ <strong>Statement</strong></span></div>
              <div className="preview-activity"><strong>Recent activity</strong><div><span className="tx-icon outgoing" aria-hidden="true">↗</span><span>Transfer to Kenji<small>Today · Demo transfer</small></span><b>−¥2,000</b></div><div><span className="tx-icon incoming" aria-hidden="true">↙</span><span>Opening deposit<small>Your first step with Shinrai</small></span><b className="amount-in">+¥10,000</b></div></div>
            </div>
            <div className="hero-caption"><span aria-hidden="true">✓</span><div><strong>Every detail, in view.</strong><span>A calmer way to stay on top of your account.</span></div></div>
          </div>
        </section>

        <section id="why-shinrai" className="landing-benefits" aria-labelledby="benefits-title">
          <div className="landing-container">
            <div className="landing-section-intro"><p className="eyebrow">THOUGHTFULLY SIMPLE</p><h2 id="benefits-title">The essentials.<br />With room to breathe.</h2><p>Your banking should make sense at a glance. Shinrai brings the things you need into focus.</p></div>
            <div className="landing-feature-grid">
              <article><span className="feature-number">01 / CLARITY</span><span className="feature-icon" aria-hidden="true">≡</span><h3>Know where you stand.</h3><p>Your balance and recent activity share one clear dashboard, so you can find the details without the digging.</p></article>
              <article><span className="feature-number">02 / CONFIDENCE</span><span className="feature-icon" aria-hidden="true">↗</span><h3>Check. Review. Send.</h3><p>Look up the recipient’s name, review your transfer, and keep the reference number in a clear completion receipt.</p></article>
              <article><span className="feature-number">03 / CONTROL</span><span className="feature-icon" aria-hidden="true">◉</span><h3>A little more privacy.</h3><p>Keep your balance out of view with one tap. Your visibility preference follows you through the app in this browser.</p></article>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-container landing-how" aria-labelledby="how-title">
          <div className="landing-section-intro"><p className="eyebrow">YOUR FIRST FEW MINUTES</p><h2 id="how-title">Get to know Shinrai.</h2><p>No real deposits. Just a straightforward way to explore the experience.</p></div>
          <ol className="landing-how-steps"><li><span>1</span><h3>Make yourself at home</h3><p>Create a demo account with your name, username, and password.</p></li><li><span>2</span><h3>Start with practice funds</h3><p>Your new account receives ¥10,000 in demo money to explore with.</p></li><li><span>3</span><h3>Try everyday banking</h3><p>Send to another demo account, browse your statement, and open account notices.</p></li></ol>
        </section>

        <section className="landing-container landing-faq" aria-labelledby="faq-title">
          <div><p className="eyebrow">GOOD TO KNOW</p><h2 id="faq-title">A few clear answers.</h2></div>
          <div><details><summary>Is Shinrai a real bank?</summary><p>No. This is a practice banking website. All balances and transfers use demo money, and no real financial services are provided.</p></details><details><summary>Can I transfer money to any account?</summary><p>You can transfer demo funds to another account registered in this app using its branch code and account number.</p></details><details><summary>Does it work on my phone?</summary><p>Yes. The navigation, dashboard, and transfer workspace adapt to smaller screens.</p></details></div>
        </section>

        <section className="landing-container"><div className="landing-final-cta"><div><p className="eyebrow">MEET YOUR NEW EVERYDAY</p><h2>A clearer view starts here.</h2><p>Explore Shinrai with a demo account of your own.</p></div><Link to="/open-account" className="btn">Create your demo account <span aria-hidden="true">→</span></Link></div></section>
      </main>
      <footer className="landing-footer landing-container"><Link to="/" className="logo"><span className="logo-mark" aria-hidden="true" />Shinrai Bank</Link><p>Practice money only. Not a real bank.</p><Link to="/login">Log in</Link><Link to="/open-account">Sign up</Link></footer>
    </div>
  );
}
