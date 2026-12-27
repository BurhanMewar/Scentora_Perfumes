import { SHEET_GUIDE } from "./constants";

/** Cards explaining each sheet and its key columns. */
export default function SheetGuide() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {SHEET_GUIDE.map((sheet) => (
        <li key={sheet.key} className="rounded-xl border border-[#EFE5D2] bg-white/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-[#0B0B0B]">{sheet.title}</p>
            <span className="rounded-full bg-[#F6EEDD] px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#7A5A28]">
              key: {sheet.keyColumn}
            </span>
          </div>
          <p className="mt-2 flex flex-wrap gap-1">
            {sheet.columns.map((c) => (
              <code key={c} className="rounded bg-[#F3EDE1] px-1.5 py-0.5 text-[11px] text-[#4A443B]">
                {c}
              </code>
            ))}
          </p>
          <p className="mt-2 text-[12px] leading-snug text-[#5E5A52]">{sheet.note}</p>
        </li>
      ))}
    </ul>
  );
}
