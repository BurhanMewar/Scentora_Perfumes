import { Button } from "@/components/admin/ui";
import type { BulkImportResult } from "@/types/models";
import { SHEET_KEYS } from "./constants";

const TITLES = { categories: "Categories", brands: "Brands", collections: "Collections", products: "Products", variants: "Variants" } as const;

/** Success summary after an import: counts per sheet and links to the catalogue screens. */
export default function ImportResultCard({ result, onReset }: { result: BulkImportResult; onReset: () => void }) {
  return (
    <div className="space-y-4" role="status">
      <div className="rounded-xl border border-[#CDE9D6] bg-[#F1FAF4] px-4 py-3 text-[13px] text-[#1F6B3A]">
        Import complete. {result.stock_movements} stock movement{result.stock_movements === 1 ? "" : "s"} recorded in inventory history; the storefront shows the changes now.
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#EFE5D2] bg-white/70">
        <table className="w-full min-w-[420px] text-left text-[13px]">
          <thead className="bg-[#FBF8F2] text-[11px] uppercase tracking-[0.12em] text-[#5E5A52]">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Sheet</th>
              <th scope="col" className="px-3 py-2 font-medium">Created</th>
              <th scope="col" className="px-3 py-2 font-medium">Updated</th>
              <th scope="col" className="px-3 py-2 font-medium">Skipped</th>
            </tr>
          </thead>
          <tbody>
            {SHEET_KEYS.map((key) => (
              <tr key={key} className="border-t border-[#F3EDE1]">
                <td className="px-3 py-2 font-medium">{TITLES[key]}</td>
                <td className="px-3 py-2 tabular-nums text-[#1F6B3A]">{result.sheets[key].create}</td>
                <td className="px-3 py-2 tabular-nums text-[#1D4F91]">{result.sheets[key].update}</td>
                <td className="px-3 py-2 tabular-nums text-[#5E5A52]">{result.sheets[key].skip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button href="/admin/products" variant="secondary">View products</Button>
        <Button href="/admin/categories" variant="secondary">View categories</Button>
        <Button href="/admin/brands" variant="secondary">View brands</Button>
        <Button variant="ghost" onClick={onReset}>Upload another file</Button>
      </div>
    </div>
  );
}
