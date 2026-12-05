import { Link } from "react-router-dom";
import { useI18n } from "../context/I18nContext.jsx";

export default function FamilyHomePage() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">{t("fam.homeTitle")}</h1>
      <p className="mb-4">{t("fam.noFarms")}</p>
      <Link to="/family" className="underline">
        {t("common.back") || "Back"}
      </Link>
    </div>
  );
}
