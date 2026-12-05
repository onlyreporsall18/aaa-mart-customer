import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Manage your AAA Mart account, saved Amalapuram addresses, and language preferences.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
