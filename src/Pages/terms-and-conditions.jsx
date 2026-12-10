import { Link } from "react-router-dom";
import ShopBreadcrumb from "../Component/ShopPageData/shop-breadcrumb";
import teamImage from "../assets/team.jpg";
import "../Css/terms-and-conditions.css";

const sections = [
  {
    id: "personal-data",
    title: "Collection of personal data",
    topics: [
      {
        title: "What personal data means",
        copy: "Personal data is information that identifies you or can reasonably be linked to you. Examples include your name, email address, shipping address, account details, and order history. Information that has been grouped or anonymized so that individuals can no longer be identified is generally treated differently.",
      },
      {
        title: "Information you provide",
        copy: "The information involved depends on the feature you use. An account form may ask for your name and email address. A purchase may involve billing, delivery, and order details. When you contact support, the details you share in your message help explain the issue. If a feature lets you upload a photo or file, share only material relevant to your request.",
      },
      {
        title: "Information from devices and other sources",
        copy: "When enabled, hosting and diagnostic services may record technical details such as your browser, device type, IP address, and errors encountered while using the site. If a purchase uses an external payment or delivery service, that provider may send back information needed to confirm payment or track a shipment.",
      },
    ],
  },
  {
    id: "cookies",
    title: "Cookies and similar technologies",
    topics: [
      {
        title: "How browser storage works",
        copy: "Cookies and local storage can help a website remember preferences, keep a session active, or maintain a cart as you browse. Where optional measurement or personalization tools are available, they can help identify which pages people use and where they encounter problems.",
      },
      {
        title: "Managing your preferences",
        copy: "Use the browser or device settings to clear stored site data or limit cookies. Clearing data may reset preferences, empty a stored cart, or require you to sign in again. If the site provides cookie controls, use them to review the choices available for optional features.",
      },
    ],
  },
  {
    id: "use-of-data",
    title: "How information is used",
    topics: [
      {
        title: "Operating and improving the marketplace",
        copy: "Account and transaction details can support registration, order confirmation, delivery, returns, and customer service. Site usage and diagnostic information, where available, can help find broken pages, investigate errors, and improve browsing and checkout.",
      },
      {
        title: "Service messages and promotions",
        copy: "Service messages can include replies to support requests, order updates, and important notices about your account. If you sign up for promotional emails and they are available, follow the unsubscribe instructions in the message to change your marketing preferences.",
      },
      {
        title: "Safety and security",
        copy: "Relevant account and transaction information can help investigate suspicious activity, resolve payment or order disputes, and protect shoppers and sellers from misuse. If you report suspicious activity, include relevant dates or reference numbers and keep passwords and full card details private.",
      },
    ],
  },
  {
    id: "sharing",
    title: "Sharing personal data",
    topics: [
      {
        title: "Sellers and service providers",
        copy: "When an order involves a seller, carrier, or payment provider, each participant may need specific details for its part of the transaction. For example, a carrier needs a shipping address and a payment provider needs information to authorize or refund a transaction. Support and hosting providers may also process information necessary to deliver their services.",
      },
      {
        title: "External sites and other disclosures",
        copy: "External services may have their own terms and privacy notices. Review those details before entering payment information, creating an account, or sharing files on their sites. Information may also need to be disclosed in response to a valid legal request or to investigate misuse of the marketplace.",
      },
    ],
  },
  {
    id: "storage",
    title: "Storage, retention, and security",
    topics: [
      {
        title: "How long information may be needed",
        copy: "Retention depends on the purpose of the record. An order record may be needed after delivery for a refund, warranty inquiry, payment dispute, or accounting requirement. A support message may be needed while a case is active and while related follow-up is possible.",
      },
      {
        title: "Access and processing locations",
        copy: "Where providers operate in different locations, records may be processed where those services are hosted. Keep your account secure with a unique password and share order or account details only through the appropriate support channel.",
      },
    ],
  },
  {
    id: "privacy-choices",
    title: "Your privacy choices",
    topics: [
      {
        title: "Access, correction, and deletion",
        copy: "You can ask about the information associated with your account, request correction of an inaccurate record, or ask about deletion, a copy of your data, or limits on its use. The options available depend on the service, the record involved, and the rules that apply. Some transaction records may need to be kept to complete an order or resolve a dispute.",
      },
    ],
  },
];

function TermsAndConditions() {
  return (
    <main>
      <ShopBreadcrumb currentPage="Terms and Conditions" />
      <div className="terms-page">
        <header className="terms-heading">
          <h1>Terms and Conditions</h1>
          <img
            src={teamImage}
            alt="Colleagues talking at their desks"
            width="1200"
            height="429"
          />
        </header>

        <article className="terms-content">
          <p className="terms-intro">
            This page explains the information involved when browsing Ecom,
            using an account, shopping through the marketplace, or contacting
            support. It also covers your choices for managing that information.
          </p>

          {sections.map(({ id, title, topics }, index) => (
            <section key={id} aria-labelledby={id}>
              <h2 id={id}>
                {index + 1}. {title}
              </h2>
              {topics.map(({ title: topicTitle, copy }) => (
                <div className="terms-topic" key={topicTitle}>
                  <h3>{topicTitle}</h3>
                  <p>{copy}</p>
                </div>
              ))}
            </section>
          ))}

          <section aria-labelledby="terms-contact">
            <h2 id="terms-contact">7. Questions and requests</h2>
            <p>
              Use the <Link to="/contact-us">Contact Us page</Link> to send a
              question or request. Describe the information or service involved
              and include an order reference if applicable. A request about
              account records may require verification before personal details
              can be shared or changed.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}

export default TermsAndConditions;
