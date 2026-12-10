// A catalog row styled like a depot shelf label. Typed props via an interface.
import type { EquipmentAvailability } from "@/lib/types";
import UnitPips from "@/components/UnitPips";

interface EquipmentLabelProps {
  item: EquipmentAvailability;
}

function availabilityText(item: EquipmentAvailability): string {
  if (item.unitsAvailable === 0) return "All out today";
  if (item.totalUnits === 1) return "In the depot today";
  return `${item.unitsAvailable} of ${item.totalUnits} in the depot today`;
}

export default function EquipmentLabel({ item }: EquipmentLabelProps) {
  const allOut = item.unitsAvailable === 0;
  return (
    <li className="label">
      <div className="label__main">
        <h3 className="label__name">{item.name}</h3>
        <p className="label__desc">{item.description}</p>
      </div>
      <div className={allOut ? "label__stock label__stock--out" : "label__stock"}>
        <UnitPips total={item.totalUnits} available={item.unitsAvailable} />
        <span>{availabilityText(item)}</span>
      </div>
    </li>
  );
}
