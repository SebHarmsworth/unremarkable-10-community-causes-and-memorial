// The contact form and its "Message not sent" page (UR-099).

/** The page a visitor lands on when the form service refuses their message: src/content/pages/message-not-sent.md. */
export const NOT_SENT_PAGE = "message-not-sent";

type PageWithSections = { id: string; data: { sections: { _block: string }[] } };

/** The page to send someone back to for another try: Contact if it has the form, or else the first page that does. */
export function contactFormPage(pages: PageWithSections[]): string | undefined {
  const withForm = pages
    .filter((page) => page.id !== NOT_SENT_PAGE && page.data.sections.some((block) => block._block === "contact"))
    .map((page) => page.id)
    .sort();
  return withForm.includes("contact") ? "contact" : withForm[0];
}
