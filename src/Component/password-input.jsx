import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

function PasswordInput({ id, name, autoComplete, minLength, label = "Password" }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? FiEyeOff : FiEye;

  return (
    <div className="password-input">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        minLength={minLength}
        required
      />
      <button
        type="button"
        aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
        aria-controls={id}
        onClick={() => setVisible((previous) => !previous)}
      >
        <Icon aria-hidden="true" />
      </button>
    </div>
  );
}

export default PasswordInput;
