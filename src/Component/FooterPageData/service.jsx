import {
  IoAirplaneOutline,
  IoGiftOutline,
  IoHeadsetOutline,
  IoCubeOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";

const services = [
  {
    title: "Free Delivery",
    description: "From all orders over $10",
    Icon: IoAirplaneOutline,
  },
  {
    title: "Support 24/7",
    description: "Shop with an expert",
    Icon: IoHeadsetOutline,
  },
  {
    title: "Gift voucher",
    description: "Refer a friend",
    Icon: IoGiftOutline,
  },
  {
    title: "Return & Refund",
    description: "Free return over $200",
    Icon: IoCubeOutline,
  },
  {
    title: "Secure payment",
    description: "100% Protected",
    Icon: IoShieldCheckmarkOutline,
  },
];

function ServiceSection() {
  return (
    <section className="service-section">
      <div className="container">
        <div className="service-grid">
          {services.map(({ title, description, Icon }) => (
            <article className="service-card" key={title}>
              <Icon className="service-icon" aria-hidden="true" />
              <div className="service-content">
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ServiceSection;
