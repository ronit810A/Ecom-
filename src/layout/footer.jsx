import "../Css/footer.css";

import ServiceSection from "../Component/FooterPageData/service";
import NewsletterSection from "../Component/FooterPageData/newsletter";
import FooterLinksSection from "../Component/FooterPageData/footer-links";

function Footer() {
  return (
    <footer>
      <ServiceSection />
      <NewsletterSection />
      <FooterLinksSection />
      <div className="footer-copyright">
        <div className="container">
          <p>Copyright © 2026 Ecom Market. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
