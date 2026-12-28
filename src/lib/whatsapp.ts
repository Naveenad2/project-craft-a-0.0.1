import { clinic } from "@/content/clinic";

export const whatsappLink = (message: string) => `https://wa.me/${clinic.whatsapp}?text=${encodeURIComponent(message)}`;

export const greeting = "Hello Craft Aesthetic Labs, I would like to book a consultation.";
export const askAbout = (name: string) => `Hello Craft Aesthetic Labs, I would like to ask about ${name}.`;
