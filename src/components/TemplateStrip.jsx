import { FAMILIES, cleanTemplate, styleOf } from "../domain/templates";
import Template from "./Template";

// 自動 first, then every look of every style. A family's first look carries its name.
const CHOICES = [
  { key: "auto", name: "自動" },
  ...Object.entries(FAMILIES).flatMap(([family, { name, variants }]) =>
    variants.map((variant, n) => ({ key: `${family}.${n}`, name: variants.length > 1 ? variant : name, title: `${name}，${variant}` }))),
];

export default function TemplateStrip({ card, onChoose }) {
  const saved = cleanTemplate(card.template) ?? "auto";
  const { family, variant } = styleOf(card);
  const chosen = saved === "auto" ? saved : `${family}.${variant}`;
  return (
    <div className="strip" role="group" aria-label="模板">
      {CHOICES.map(({ key, name, title }) => (
        <button key={key} type="button" title={title} aria-label={title} aria-pressed={key === chosen} onClick={() => onChoose(key)}>
          <span className="s box" aria-hidden="true"><Template card={{ ...card, template: key }} /></span>
          {name}
        </button>
      ))}
    </div>
  );
}
