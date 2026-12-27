"use client";

import { useParams } from "next/navigation";
import PageEditor from "@/components/admin/page-builder/PageEditor";

/** Admin › Page Builder › editor for one page layout (/admin/page-builder/home, /admin/page-builder/global…). */
export default function PageBuilderEditorPage() {
  const { key } = useParams<{ key: string }>();
  return <PageEditor key={key} pageKey={key} />;
}
