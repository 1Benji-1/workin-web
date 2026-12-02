import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import type { FreelancerVerification, KycDocumentType } from "@freelance/types";
import { getMyKycVerification, submitFreelancerKyc } from "@freelance/api";
import { Card, Button, Input, Badge } from "@freelance/ui";
import { supabase } from "../../shared/lib/supabaseClient";
import { uploadKycDocument } from "../../shared/lib/storage";
import { useAuth } from "../../shared/context/AuthContext";
import { useLocale } from "../../shared/context/LocaleContext";

const BOLIVIA_CITIES = [
  "La Paz",
  "Santa Cruz de la Sierra",
  "Cochabamba",
  "El Alto",
  "Sucre",
  "Tarija",
  "Oruro",
  "Potosí",
  "Trinidad",
  "Cobija",
  "Otra ciudad",
];

const DOC_TYPE_OPTIONS: { value: KycDocumentType; labelEs: string; labelEn: string }[] = [
  { value: "ci", labelEs: "Cédula de Identidad / DNI", labelEn: "National ID (Bolivia CI / LATAM)" },
  { value: "pasaporte", labelEs: "Pasaporte vigente", labelEn: "Valid Passport" },
  {
    value: "credencial_universitaria",
    labelEs: "Credencial Universitaria / Matrícula",
    labelEn: "University Credential / Student ID",
  },
];

export function KycVerificationCard() {
  const { user, profile, refreshProfile } = useAuth();
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [record, setRecord] = useState<FreelancerVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState<"front" | "back" | "selfie" | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [documentType, setDocumentType] = useState<KycDocumentType>("ci");
  const [documentNumber, setDocumentNumber] = useState("");
  const [country, setCountry] = useState(profile?.country || "BO");
  const [city, setCity] = useState(profile?.city || "La Paz");
  const [university, setUniversity] = useState(profile?.education || "");
  const [frontUrl, setFrontUrl] = useState("");
  const [backUrl, setBackUrl] = useState("");
  const [selfieUrl, setSelfieUrl] = useState("");

  const loadKyc = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await getMyKycVerification(supabase, user.id);
    setRecord(data);
    if (data) {
      setDocumentType(data.documentType);
      setDocumentNumber(data.documentNumber);
      setCountry(data.country || "BO");
      setCity(data.city || "La Paz");
      setUniversity(data.universityOrInstitution || "");
      setFrontUrl(data.documentFrontUrl || "");
      setBackUrl(data.documentBackUrl || "");
      setSelfieUrl(data.selfieUrl || "");
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadKyc();
  }, [loadKyc]);

  const handleFileUpload = async (
    field: "front" | "back" | "selfie",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 10 * 1024 * 1024) {
      setFeedback({
        type: "error",
        text: isEn ? "File exceeds 10 MB limit." : "El archivo supera el límite máximo de 10 MB.",
      });
      return;
    }

    setUploadingField(field);
    setFeedback(null);
    const res = await uploadKycDocument(user.id, file);
    setUploadingField(null);

    if (res.error || !res.url) {
      setFeedback({
        type: "error",
        text: res.error || (isEn ? "Failed to upload file" : "Error al subir documento"),
      });
      return;
    }

    if (field === "front") setFrontUrl(res.url);
    if (field === "back") setBackUrl(res.url);
    if (field === "selfie") setSelfieUrl(res.url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFeedback(null);

    if (!documentNumber.trim()) {
      setFeedback({
        type: "error",
        text: isEn ? "Please enter your document number." : "Ingresa tu número de documento.",
      });
      return;
    }
    if (!frontUrl) {
      setFeedback({
        type: "error",
        text: isEn
          ? "Please upload the front photo or PDF of your ID document."
          : "Debes subir la imagen o PDF del anverso de tu documento.",
      });
      return;
    }

    setSubmitting(true);
    const { error } = await submitFreelancerKyc(supabase, {
      documentType,
      documentNumber: documentNumber.trim(),
      country: country.trim() || "BO",
      city: city.trim() || "La Paz",
      universityOrInstitution: university.trim() || undefined,
      documentFrontUrl: frontUrl,
      documentBackUrl: backUrl || undefined,
      selfieUrl: selfieUrl || undefined,
    });
    setSubmitting(false);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setFeedback({
      type: "success",
      text: isEn
        ? "Identity verification submitted! Our Support team will review it shortly."
        : "¡Documentos enviados! Nuestro equipo de Soporte revisará tu verificación a la brevedad.",
    });
    await Promise.all([loadKyc(), refreshProfile()]);
  };

  if (loading) {
    return (
      <Card>
        <div className="py-8 text-center text-sm text-slate-500">
          {isEn ? "Loading verification status..." : "Cargando estado de verificación..."}
        </div>
      </Card>
    );
  }

  const effectiveStatus = record?.status || profile?.kycStatus || "not_submitted";

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* APPROVED STATE */}
      {effectiveStatus === "approved" && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="emerald" dot>
                  {isEn ? "Identity verified" : "Identidad verificada"}
                </Badge>
                {record?.reviewedAt && (
                  <span className="text-xs text-slate-500">
                    {new Date(record.reviewedAt).toLocaleDateString(isEn ? "en-US" : "es-BO")}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {isEn
                  ? "Your identity is verified on WorkIn"
                  : "Tu identidad está verificada en WorkIn"}
              </h3>
              <p className="text-sm text-slate-600 max-w-xl">
                {isEn
                  ? "You display the Verified badge on your public profile and have full access to publish services, apply to open projects, and receive protected payments."
                  : "Tu perfil público muestra la insignia de Verificado y tienes acceso completo para publicar servicios, postular a encargos abiertos y recibir pagos protegidos."}
              </p>
              {record && (
                <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-600">
                  <span className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1">
                    <strong>{isEn ? "Location:" : "Ubicación:"}</strong> {record.city}, {record.country}
                  </span>
                  <span className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1 font-mono">
                    <strong>{isEn ? "Doc:" : "Doc:"}</strong> ****
                    {record.documentNumber.slice(-4)}
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link to="/services/new">
                <Button variant="emerald" size="sm">
                  {isEn ? "+ Publish Service" : "+ Publicar Servicio"}
                </Button>
              </Link>
              <Link to="/projects">
                <Button variant="outline" size="sm">
                  {isEn ? "Browse Projects" : "Ver Proyectos"}
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* PENDING STATE */}
      {effectiveStatus === "pending" && (
        <Card className="border-amber-200 bg-amber-50/40">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="warning" dot>
                {isEn ? "Pending Review" : "En Revisión por Soporte"}
              </Badge>
              {record?.submittedAt && (
                <span className="text-xs text-slate-500">
                  {isEn ? "Submitted:" : "Enviada:"}{" "}
                  {new Date(record.submittedAt).toLocaleString(isEn ? "en-US" : "es-BO")}
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {isEn
                ? "We are validating your identity documents"
                : "Estamos validando tu documentación"}
            </h3>
            <p className="text-sm text-slate-600">
              {isEn
                ? "Our Support team reviews identity submissions manually to protect clients and keep WorkIn trustworthy. Once approved, you will receive a notification and unlock service publishing."
                : "Nuestro equipo de Soporte revisa manualmente cada solicitud para proteger a los clientes y mantener un marketplace confiable. Al aprobarse recibirás una notificación instantánea."}
            </p>
            {record && (
              <div className="grid sm:grid-cols-3 gap-3 pt-2">
                <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs">
                  <span className="text-slate-400 block">{isEn ? "Document Type" : "Tipo de documento"}</span>
                  <span className="font-semibold text-slate-800">
                    {(() => {
                      const opt = DOC_TYPE_OPTIONS.find((o) => o.value === record.documentType);
                      return opt ? (isEn ? opt.labelEn : opt.labelEs) : record.documentType;
                    })()}
                  </span>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs">
                  <span className="text-slate-400 block">{isEn ? "Location" : "Ubicación"}</span>
                  <span className="font-semibold text-slate-800">
                    {record.city}, {record.country}
                  </span>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs">
                  <span className="text-slate-400 block">{isEn ? "Attachments" : "Archivos adjuntos"}</span>
                  <span className="font-semibold text-emerald-700">
                    {isEn ? "Front ID uploaded ✓" : "Anverso cargado ✓"}
                    {record.documentBackUrl ? (isEn ? " · Back ✓" : " · Reverso ✓") : ""}
                  </span>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* REJECTED NOTICE */}
      {effectiveStatus === "rejected" && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge variant="danger">{isEn ? "Action Required — Rejected" : "Observada — Requiere Corrección"}</Badge>
          </div>
          <p className="text-sm font-semibold text-rose-900">
            {isEn ? "Reason provided by Support:" : "Motivo indicado por Soporte:"}
          </p>
          <p className="text-sm text-rose-800">
            {record?.rejectionReason ||
              (isEn
                ? "Document image was unclear. Please upload a sharper photo and resubmit."
                : "La imagen del documento no era legible. Sube una foto más nítida y vuelve a enviar.")}
          </p>
        </div>
      )}

      {/* SUBMISSION / RESUBMISSION FORM */}
      {(effectiveStatus === "not_submitted" || effectiveStatus === "rejected") && (
        <Card
          title={
            effectiveStatus === "rejected"
              ? isEn
                ? "Resubmit Identity Verification"
                : "Reenviar Verificación de Identidad"
              : isEn
              ? "Verify Your Professional Identity"
              : "Verifica tu identidad como profesional"
          }
          description={
            isEn
              ? "One-time step before publishing services or applying to open projects. Your documents are stored privately and visible only to WorkIn Support."
              : "Requisito único antes de publicar servicios o postular a encargos abiertos. Tus documentos se guardan de forma privada y solo los revisa Soporte WorkIn."
          }
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {isEn ? "Document Type" : "Tipo de Documento"}
                </label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value as KycDocumentType)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  {DOC_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isEn ? opt.labelEn : opt.labelEs}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label={isEn ? "Document Number" : "Número de Documento"}
                placeholder="Ej: 8392014 LP"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                required
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {isEn ? "Country" : "País de Residencia"}
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="BO">🇧🇴 Bolivia</option>
                  <option value="PE">🇵🇪 Perú</option>
                  <option value="CL">🇨🇱 Chile</option>
                  <option value="AR">🇦🇷 Argentina</option>
                  <option value="CO">🇨🇴 Colombia</option>
                  <option value="MX">🇲🇽 México</option>
                  <option value="EC">🇪🇨 Ecuador</option>
                  <option value="UY">🇺🇾 Uruguay</option>
                  <option value="PY">🇵🇾 Paraguay</option>
                  <option value="OTRO">{isEn ? "Other LATAM / Remote" : "Otro país"}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {isEn ? "City" : "Ciudad"}
                </label>
                {country === "BO" ? (
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    {BOLIVIA_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isEn ? "Your city" : "Tu ciudad"}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                )}
              </div>

              <div className="sm:col-span-2">
                <Input
                  label={
                    isEn
                      ? "University / Institution (Optional)"
                      : "Universidad o Institución (Opcional)"
                  }
                  placeholder="Ej: UMSA, UPB, UCB, UAGRM, UMSS..."
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                />
              </div>
            </div>

            {/* File Uploads */}
            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  {isEn ? "1. ID Front *" : "1. Anverso Documento *"}
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload("front", e)}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
                />
                {uploadingField === "front" && (
                  <p className="text-xs text-indigo-600 font-medium">
                    {isEn ? "Uploading..." : "Subiendo..."}
                  </p>
                )}
                {frontUrl && (
                  <p className="text-xs text-emerald-700 font-semibold">
                    ✓ {isEn ? "Front file ready" : "Anverso cargado"}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  {isEn ? "2. ID Back (Optional)" : "2. Reverso (Opcional)"}
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload("back", e)}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-800 hover:file:bg-slate-300"
                />
                {uploadingField === "back" && (
                  <p className="text-xs text-indigo-600 font-medium">
                    {isEn ? "Uploading..." : "Subiendo..."}
                  </p>
                )}
                {backUrl && (
                  <p className="text-xs text-emerald-700 font-semibold">
                    ✓ {isEn ? "Back file ready" : "Reverso cargado"}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  {isEn ? "3. Selfie w/ ID (Optional)" : "3. Selfie con CI (Opcional)"}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload("selfie", e)}
                  className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-800 hover:file:bg-slate-300"
                />
                {uploadingField === "selfie" && (
                  <p className="text-xs text-indigo-600 font-medium">
                    {isEn ? "Uploading..." : "Subiendo..."}
                  </p>
                )}
                {selfieUrl && (
                  <p className="text-xs text-emerald-700 font-semibold">
                    ✓ {isEn ? "Selfie ready" : "Selfie cargada"}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
              <span className="text-emerald-600 text-base leading-none">🔒</span>
              <span>
                {isEn
                  ? "Your documents are never shown publicly. Only verified WorkIn Support reviewers can inspect them strictly for identity confirmation."
                  : "Tus documentos nunca se muestran al público. Solo el equipo autorizado de Soporte WorkIn puede consultarlos exclusivamente para validar tu identidad."}
              </span>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="emerald"
                size="lg"
                loading={submitting}
                disabled={submitting || Boolean(uploadingField)}
              >
                {isEn
                  ? "Submit Documents for Verification"
                  : "Enviar documentos para verificación"}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
