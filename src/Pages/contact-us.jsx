import ContactForm from "../Component/ContactPageData/contact-form";
import ContactOffices from "../Component/ContactPageData/contact-offices";
import ContactCards from "../Component/ContactPageData/contact-cards";
import ShopBreadcrumb from "../Component/ShopPageData/shop-breadcrumb";
import "../Css/contact-us.css";

function ContactUs() {
  return (
    <main className="contact-page">
      <ShopBreadcrumb currentPage="Contact Us" />
      <ContactForm />
      <ContactOffices />
      <ContactCards />
    </main>
  );
}

export default ContactUs;
