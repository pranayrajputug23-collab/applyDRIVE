export type ApplicationStatus = "Wishlist" | "Applied" | "Assessment" | "Interview" | "Offer" | "Rejected";

export type Application = {
  id: string;
  company: string;
  role: string;
  location: string;
  salary: string;
  date: string;
  status: ApplicationStatus;
  color: string;
  note?: string;
  description?: string;
  interview?: string;
  url?: string;
};
