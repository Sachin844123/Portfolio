import { z } from "zod";

export const collections = [
  "projects",
  "events",
  "certificates",
  "writeups",
  "platforms",
  "credentials",
  "skills",
  "experience",
  "achievements",
  "education",
  "socialLinks",
  "profile",
  "settings",
  "resume",
] as const;
export type Collection = (typeof collections)[number];
export const collectionSchema = z.enum(collections);
export const idSchema = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,88}$/)
  .refine(
    (id) => !Object.hasOwn(Object.prototype, id),
    "Use a record identifier.",
  );
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(90);
const label = z.string().trim().max(180);
const detail = z.string().trim().max(5000);
const list = z.array(label.min(1)).max(40);
export const urlSchema = z
  .string()
  .max(1800)
  .refine((value) => {
    if (/^\/(?:images|certificates|resume)\/[a-zA-Z0-9_./-]+$/.test(value))
      return !value.includes("..");
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "Use a trusted HTTPS URL or a supported local asset path.");
const date = z.iso.date();
const number = z.number().int().min(0).max(100000000);
const optional = <T extends z.ZodType>(schema: T) => schema.optional();

const fields = {
  title: label.min(1),
  slug: optional(slugSchema),
  summary: optional(detail),
  description: optional(detail),
  category: optional(label),
  issuer: optional(label),
  organizer: optional(label),
  year: optional(z.number().int().min(1900).max(2200)),
  technologies: optional(list),
  categories: optional(list),
  skills: optional(list),
  tools: optional(list),
  references: optional(z.array(urlSchema).max(30)),
  imageUrl: optional(urlSchema),
  coverImageUrl: optional(urlSchema),
  thumbnailUrl: optional(urlSchema),
  logoUrl: optional(urlSchema),
  pdfUrl: optional(urlSchema),
  verificationUrl: optional(urlSchema),
  githubUrl: optional(urlSchema),
  liveUrl: optional(urlSchema),
  documentationUrl: optional(urlSchema),
  eventUrl: optional(urlSchema),
  scoreboardUrl: optional(urlSchema),
  ctfTimeUrl: optional(urlSchema),
  profileUrl: optional(urlSchema),
  screenshots: optional(z.array(urlSchema).max(25)),
  problem: optional(detail),
  solution: optional(detail),
  architecture: optional(detail),
  contribution: optional(detail),
  solveSummary: optional(detail),
  features: optional(list),
  challenges: optional(list),
  securityConsiderations: optional(list),
  results: optional(list),
  lessonsLearned: optional(list),
  projectStatus: optional(label),
  eventStatus: optional(label),
  eventDate: optional(date),
  endDate: optional(date),
  issueDate: optional(date),
  expiryDate: optional(date),
  participationType: optional(z.enum(["individual", "team"])),
  format: optional(label),
  teamName: optional(label),
  rank: optional(number),
  totalTeams: optional(number),
  points: optional(number),
  challengesSolved: optional(number),
  achievement: optional(label),
  eventId: optional(idSchema),
  recipientName: optional(label),
  certificateType: optional(
    z.enum([
      "participation",
      "achievement",
      "winner",
      "finalist",
      "qualification",
      "completion",
    ]),
  ),
  credentialId: optional(label),
  credentialType: optional(label),
  completionStatus: optional(label),
  challengeName: optional(label),
  difficulty: optional(label),
  content: optional(z.string().trim().max(35000)),
  username: optional(label),
  verifiedBadge: optional(label),
  verifiedDate: optional(date),
  dateLabel: optional(label),
  location: optional(label),
  headline: optional(label),
  statement: optional(label),
  availability: optional(label),
  email: optional(z.email().max(254)),
  metaTitle: optional(label),
  metaDescription: optional(z.string().trim().max(320)),
  sectionOrder: optional(list),
  hiddenSections: optional(list),
  analyticsEnabled: optional(z.boolean()),
  privacyReviewed: optional(z.boolean()),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(-10000).max(10000).default(0),
  publicationStatus: z.enum(["draft", "published"]).default("draft"),
};
const editable = z.strictObject(fields);
export const storedSchema = editable.extend({
  id: idSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
  publishedAt: z.number().optional(),
});
export type RecordData = z.infer<typeof storedSchema>;
export type EditableRecord = z.input<typeof editable>;
export type Field = keyof typeof fields;

const common = ["title", "publicationStatus", "sortOrder", "featured"] as const;
export const modules: Record<
  Collection,
  { label: string; fields: readonly Field[]; required?: readonly Field[] }
> = {
  projects: {
    label: "Projects",
    fields: [
      ...common,
      "slug",
      "summary",
      "description",
      "category",
      "technologies",
      "year",
      "projectStatus",
      "thumbnailUrl",
      "coverImageUrl",
      "screenshots",
      "githubUrl",
      "liveUrl",
      "documentationUrl",
      "problem",
      "solution",
      "architecture",
      "contribution",
      "features",
      "challenges",
      "securityConsiderations",
      "results",
      "lessonsLearned",
      "privacyReviewed",
    ],
    required: ["slug", "summary", "category"],
  },
  events: {
    label: "CTF events",
    fields: [
      ...common,
      "slug",
      "organizer",
      "description",
      "eventDate",
      "endDate",
      "format",
      "participationType",
      "teamName",
      "rank",
      "totalTeams",
      "points",
      "challengesSolved",
      "categories",
      "eventStatus",
      "solveSummary",
      "achievement",
      "logoUrl",
      "eventUrl",
      "scoreboardUrl",
      "ctfTimeUrl",
      "privacyReviewed",
    ],
    required: ["slug", "organizer", "eventStatus"],
  },
  certificates: {
    label: "CTF certificates",
    fields: [
      ...common,
      "eventId",
      "issuer",
      "recipientName",
      "teamName",
      "certificateType",
      "issueDate",
      "credentialId",
      "imageUrl",
      "pdfUrl",
      "verificationUrl",
      "achievement",
      "description",
      "privacyReviewed",
    ],
    required: ["issuer", "certificateType"],
  },
  writeups: {
    label: "CTF write-ups",
    fields: [
      ...common,
      "slug",
      "eventId",
      "challengeName",
      "category",
      "difficulty",
      "summary",
      "description",
      "content",
      "tools",
      "references",
      "coverImageUrl",
      "lessonsLearned",
      "privacyReviewed",
    ],
    required: ["slug", "challengeName", "category", "summary", "content"],
  },
  platforms: {
    label: "CTF profiles",
    fields: [
      ...common,
      "username",
      "profileUrl",
      "imageUrl",
      "rank",
      "challengesSolved",
      "verifiedBadge",
      "verifiedDate",
      "privacyReviewed",
    ],
    required: ["username", "profileUrl"],
  },
  credentials: {
    label: "Professional credentials",
    fields: [
      ...common,
      "issuer",
      "description",
      "credentialType",
      "completionStatus",
      "issueDate",
      "expiryDate",
      "year",
      "credentialId",
      "verificationUrl",
      "imageUrl",
      "pdfUrl",
      "skills",
      "privacyReviewed",
    ],
    required: ["issuer", "credentialType"],
  },
  skills: {
    label: "Skills",
    fields: [...common, "skills"],
    required: ["skills"],
  },
  experience: {
    label: "Experience",
    fields: [
      ...common,
      "issuer",
      "dateLabel",
      "location",
      "description",
      "imageUrl",
      "pdfUrl",
      "privacyReviewed",
    ],
  },
  achievements: {
    label: "Research and achievements",
    fields: [
      ...common,
      "issuer",
      "category",
      "dateLabel",
      "achievement",
      "description",
      "certificateType",
      "imageUrl",
      "pdfUrl",
      "verificationUrl",
      "privacyReviewed",
    ],
  },
  education: {
    label: "Education",
    fields: [
      ...common,
      "issuer",
      "dateLabel",
      "location",
      "description",
      "skills",
    ],
  },
  socialLinks: {
    label: "Social links",
    fields: [...common, "profileUrl"],
    required: ["profileUrl"],
  },
  profile: {
    label: "Profile",
    fields: [
      ...common,
      "headline",
      "statement",
      "summary",
      "description",
      "availability",
      "email",
    ],
  },
  settings: {
    label: "Website settings",
    fields: [
      ...common,
      "metaTitle",
      "metaDescription",
      "sectionOrder",
      "hiddenSections",
      "analyticsEnabled",
    ],
  },
  resume: {
    label: "Résumé",
    fields: [...common, "pdfUrl", "privacyReviewed"],
    required: ["pdfUrl"],
  },
};
export const singleton = new Set<Collection>(["profile", "settings", "resume"]);
export const assetFields = new Set<Field>([
  "imageUrl",
  "pdfUrl",
  "coverImageUrl",
  "thumbnailUrl",
  "logoUrl",
  "screenshots",
]);
const phoneLike = /(?:\+?91[\s.-]*)?[6-9](?:[\s.-]*\d){9}/;
export function validateRecord(collection: Collection, input: unknown) {
  const allowed = modules[collection];
  return editable
    .superRefine((record, ctx) => {
      for (const field of Object.keys(record) as Field[]) {
        if (!allowed.fields.includes(field))
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "Field is unavailable for this collection.",
          });
      }
      if (record.publicationStatus !== "published") return;
      for (const field of allowed.required ?? []) {
        const value = record[field];
        if (
          value === undefined ||
          value === "" ||
          (Array.isArray(value) && !value.length)
        )
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "Required for publication.",
          });
      }
      if (collection === "certificates" && !record.imageUrl && !record.pdfUrl)
        ctx.addIssue({
          code: "custom",
          path: ["imageUrl"],
          message: "Add an image or a PDF.",
        });
      if (
        collection === "events" &&
        record.eventStatus?.toLowerCase() === "upcoming" &&
        !record.eventDate
      )
        ctx.addIssue({
          code: "custom",
          path: ["eventDate"],
          message: "Add a date for an upcoming event.",
        });
      if (
        allowed.fields.some(
          (field) => assetFields.has(field) && Boolean(record[field]),
        ) &&
        !record.privacyReviewed
      )
        ctx.addIssue({
          code: "custom",
          path: ["privacyReviewed"],
          message:
            "Confirm that public media have been reviewed for personal information.",
        });
      if (collection === "writeups" && !record.privacyReviewed)
        ctx.addIssue({
          code: "custom",
          path: ["privacyReviewed"],
          message:
            "Confirm public release is authorized and the write-up contains no credentials or private data.",
        });
      for (const field of [
        "title",
        "summary",
        "description",
        "content",
        "statement",
      ] as const) {
        const value = record[field];
        if (value && phoneLike.test(value))
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "Remove personal telephone numbers before publishing.",
          });
      }
      if (
        record.endDate &&
        record.eventDate &&
        record.endDate < record.eventDate
      )
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Use a date on or after the event start.",
        });
      if (
        record.rank !== undefined &&
        (record.rank < 1 ||
          (record.totalTeams !== undefined && record.rank > record.totalTeams))
      )
        ctx.addIssue({
          code: "custom",
          path: ["rank"],
          message: "Enter a valid placement.",
        });
    })
    .safeParse(input);
}

export const inquiryCategories = [
  "Cybersecurity opportunity",
  "Internship opportunity",
  "Security research collaboration",
  "CTF team invitation",
  "Technical collaboration",
  "Bug bounty discussion",
  "General inquiry",
] as const;
export const contactSchema = z.strictObject({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  organization: z.string().trim().max(140).optional(),
  category: z.enum(inquiryCategories),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(15).max(3500),
  privacy: z.literal(true),
  website: z.string().max(150).optional(),
  requestId: z.uuid(),
});
export const inboxPatch = z.strictObject({
  read: z.boolean().optional(),
  followUp: z.boolean().optional(),
  starred: z.boolean().optional(),
  archived: z.boolean().optional(),
  replied: z.boolean().optional(),
  notes: z.string().trim().max(4000).optional(),
});
export type Contact = Omit<
  z.infer<typeof contactSchema>,
  "website" | "requestId" | "privacy"
> &
  z.infer<typeof inboxPatch> & { id: string; createdAt: number };
export const challengeCategories = [
  "Web Exploitation",
  "Cryptography",
  "Digital Forensics",
  "Reverse Engineering",
  "Binary Exploitation",
  "OSINT",
  "Networking",
  "Miscellaneous",
] as const;
export const sections = [
  "about",
  "expertise",
  "projects",
  "ctf",
  "experience",
  "credentials",
  "research",
  "education",
  "contact",
] as const;
