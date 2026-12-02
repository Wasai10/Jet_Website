import { request } from "./auth.service";

export interface Subscriber {
  id: string;
  email: string;
  createdAt: string;
  status: string;
}

export const newsletterService = {
  async subscribe(email: string): Promise<{ message: string; subscriber: Subscriber }> {
    return request<{ message: string; subscriber: Subscriber }>(
      "POST",
      "/newsletter/subscribe",
      { email }
    );
  },

  async getSubscribers(): Promise<Subscriber[]> {
    const data = await request<{ subscribers: Subscriber[] }>("GET", "/newsletter/subscribers");
    return data.subscribers;
  },
};
