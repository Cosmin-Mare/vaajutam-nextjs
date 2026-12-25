import {
  firestoreGetMembers,
  firestoreGetPostById,
  firestoreGetPosts,
  firestoreGetProjectById,
  firestoreGetProjects,
  firestoreGetSponsorPartners,
} from "@/lib/firestore";
import { isFirebaseConfigured, warnIfNoFirebase } from "@/lib/firebase-admin";
import type { Member, Post, Project, SponsorPartner } from "@/lib/types";

/*
 * Errors from Firestore are not caught here. When `getStaticProps` throws, Next
 * keeps serving the last good page and tries again soon; an empty list or a 404
 * returned instead would replace that page.
 */

export async function loadPosts(): Promise<Post[]> {
  if (!isFirebaseConfigured()) {
    warnIfNoFirebase();
    return [];
  }
  return firestoreGetPosts();
}

export async function loadMembers(): Promise<Member[]> {
  if (!isFirebaseConfigured()) {
    warnIfNoFirebase();
    return [];
  }
  return firestoreGetMembers();
}

export async function loadProjects(): Promise<Project[]> {
  if (!isFirebaseConfigured()) {
    warnIfNoFirebase();
    return [];
  }
  return firestoreGetProjects();
}

export async function loadSponsorPartners(): Promise<SponsorPartner[]> {
  if (!isFirebaseConfigured()) {
    warnIfNoFirebase();
    return [];
  }
  return firestoreGetSponsorPartners();
}

export async function getPostById(id: number): Promise<Post | undefined> {
  if (!isFirebaseConfigured()) return undefined;
  return firestoreGetPostById(id);
}

export async function getProjectById(id: number): Promise<Project | undefined> {
  if (!isFirebaseConfigured()) return undefined;
  return firestoreGetProjectById(id);
}
