import { FaGlobeAmericas, FaStore, FaUsers, FaUserTie } from "react-icons/fa";

const stats = [
  {
    icon: FaUserTie,
    value: "12 Years",
    text: "We've more than 12 years working experience.",
  },
  {
    icon: FaUsers,
    value: "2000+ Employee",
    text: "We've more than 2000 employees working near you.",
  },
  {
    icon: FaStore,
    value: "68 Branches",
    text: "We have 68 branches across the country and are expanding.",
  },
  {
    icon: FaGlobeAmericas,
    value: "15 Countries",
    text: "We are present in 15 countries around the world.",
  },
];

function AboutStats() {
  return (
    <section className="about-stats">
      <div className="container">
        <div className="row">
          <div className="col-lg-10 mx-auto about-stats-grid">
            {stats.map(({ icon: Icon, value, text }) => (
              <article className="about-stat" key={value}>
                <span className="about-stat-icon">
                  <Icon />
                </span>
                <div>
                  <h2>{value}</h2>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutStats;
