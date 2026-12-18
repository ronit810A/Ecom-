import { FiArrowRight, FiX } from "react-icons/fi";
import { Modal } from "react-bootstrap";

export function IconButton({ label, children, ...props }) {
  return <button type="button" className="icon-btn" aria-label={label} title={label} {...props}>{children}</button>;
}

export function Avatar({ id }) {
  return <span className="avatar"><img src={"/images/staft"+id+".png"} alt="" /></span>;
}

export function Panel({ title, action, children, className="" }) {
  return <section className={"panel " + className}>
    {title && <div className="panel-head"><h2>{title}</h2>{action}</div>}
    {children}
  </section>;
}

export function More({ onClick }) {
  return <button className="text-action" onClick={onClick}>View all <FiArrowRight /></button>;
}

export function Badge({ children }) {
  return <span className={"pill " + children}>{children}</span>;
}

export function Dialog({ title, close, children }) {
  return <Modal show centered onHide={close} aria-labelledby="dialog-title">
    <Modal.Body>
      <div className="panel-head"><h2 id="dialog-title">{title}</h2>
        <IconButton label="Close" onClick={close}><FiX /></IconButton>
      </div>
      {children}
    </Modal.Body>
  </Modal>;
}

export function Thumb({ item }) {
  return <span className="thumb">{item.image && <img src={item.image} alt="" />}</span>;
}

export function Heading({ title, subtitle, children }) {
  return <div className="heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    <div className="actions">{children}</div></div>;
}
