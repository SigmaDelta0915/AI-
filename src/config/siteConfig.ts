/// <reference types="vite/client" />

export const SITE_CONFIG = {
  operatorName: (import.meta.env?.VITE_OPERATOR_NAME || "").trim(),
  contactEmail: (import.meta.env?.VITE_CONTACT_EMAIL || "").trim(),
  contactFormUrl: (import.meta.env?.VITE_CONTACT_FORM_URL || "").trim(),
};
