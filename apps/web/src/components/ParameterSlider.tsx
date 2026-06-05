type ParameterSliderProps = {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

export function ParameterSlider({
  id,
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}: ParameterSliderProps) {
  const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;

  return (
    <label className="control-field" htmlFor={id}>
      <div className="control-field__header">
        <span>{label}</span>
        <span className="control-field__value">
          {value.toFixed(decimals)}
          {unit ? ` ${unit}` : ""}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
