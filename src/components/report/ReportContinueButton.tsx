import { Slab } from "../common/Slab";

type Props = { label?: string; onPress: () => void; disabled?: boolean };

export function ReportContinueButton({ label = "Continue", onPress, disabled }: Props) {
  return <Slab label={label} trailing="arrow-forward" onPress={onPress} disabled={disabled} />;
}
