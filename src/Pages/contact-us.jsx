import ContactForm from "../Component/ContactPageData/contact-form";
import ContactOffices from "../Component/ContactPageData/contact-offices";
import ContactCards from "../Component/ContactPageData/contact-cards";
import "../Css/contact-us.css";

function ContactUs() {
  return (
    <main className="contact-page">
      <ContactForm />
      <ContactOffices />
      <ContactCards />
    </main>
  );
}

export default ContactUs;
