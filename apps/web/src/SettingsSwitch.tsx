type Props = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

export default function SettingsSwitch({label, checked, disabled = false, onChange}: Props) {
  return <label className="settings-switch">
    <input
      type="checkbox"
      role="switch"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={event => onChange(event.currentTarget.checked)}
    />
    <span className="settings-switch-track" aria-hidden="true"><span className="settings-switch-thumb"/></span>
  </label>;
}
