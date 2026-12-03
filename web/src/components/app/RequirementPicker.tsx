import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useStore } from "@/lib/stubbleswap/store";
import { SelectField } from "./Field";

export function useRequirement() {
  const [id, choose] = useState("");
  const options = useStore((s) => s.requirements);
  const requirement = options.find((option) => option.id === id) ?? options[0];
  const picker = requirement
    ? <div className="mb-5 max-w-sm"><SelectField label="Requirement" value={requirement.id} onChange={(e) => choose(e.target.value)}>
      {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
    </SelectField></div>
    : <div className="rounded-xl border bg-card p-5 text-sm">Set up a requirement to find supply. <Link className="font-medium text-primary underline" to="/buyer/needs">Go to My needs</Link></div>;
  return { requirement, picker };
}
