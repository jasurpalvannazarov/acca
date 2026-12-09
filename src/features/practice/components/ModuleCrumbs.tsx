import { getTranslations } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

type Props = {
  courseId: string;
  courseTitle: string;
  moduleId: string;
  moduleTitle: string;
  extra: { label: string; href?: string }[];
};

/** Breadcrumbs for pages below a module (questions, practice, import). */
export async function ModuleCrumbs({
  courseId,
  courseTitle,
  moduleId,
  moduleTitle,
  extra,
}: Props): Promise<React.JSX.Element> {
  const t = await getTranslations("courses");
  return (
    <Breadcrumbs
      label={t("breadcrumb")}
      items={[
        { label: t("title"), href: "/courses" },
        { label: courseTitle, href: `/courses/${courseId}` },
        { label: moduleTitle, href: `/courses/${courseId}/modules/${moduleId}` },
        ...extra,
      ]}
    />
  );
}
