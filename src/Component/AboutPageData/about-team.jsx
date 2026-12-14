import staff1 from "../../assets/staft1.png";
import staff2 from "../../assets/staft2.png";
import staff3 from "../../assets/staft3.png";
import staff4 from "../../assets/staft4.png";
import staff5 from "../../assets/staft5.png";
import staff6 from "../../assets/staft6.png";
import staff7 from "../../assets/staft7.png";
import staff8 from "../../assets/staft8.png";

const team = [
  ["Ronald Richards", "Chief Executive Officer", staff1],
  ["Jenny Wilson", "Chief Financial Officer", staff2],
  ["Cody Fisher", "Chief Operating Officer", staff3],
  ["Jacob Jones", "Chief Technology Officer", staff4],
  ["Leslie Alexander", "Chief Marketing Officer", staff5],
  ["Ralph Edwards", "Chief Human Resources Officer", staff6],
  ["Eleanor Pena", "Chief Legal Officer", staff7],
  ["Theresa Webb", "Chief Product Officer", staff8],
];

function AboutTeam() {
  return (
    <section id="team" className="about-section about-team">
      <div className="container">
        <div className="row">
          <div className="col-lg-10 mx-auto">
            <header className="heading about-section-heading">
              <span className="about-eyebrow">BEHIND THE BRANDS</span>
              <h2>
                The people who work at Ecom share the vision and values of our
                community.
              </h2>
            </header>
            <div className="about-team-grid">
              {team.map(([name, role, photo]) => (
                <article className="about-team-card" key={name}>
                  <img src={photo} alt={name} />
                  <h3>{name}</h3>
                  <p>{role}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutTeam;
