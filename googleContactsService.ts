
import { Contact } from "./types";

const SCOPES = 'https://www.googleapis.com/auth/contacts';

export class GoogleContactsService {
  private accessToken: string | null = null;

  getClientId(): string {
    return localStorage.getItem('google_client_id') || '';
  }

  setClientId(id: string) {
    localStorage.setItem('google_client_id', id);
  }

  async requestToken(): Promise<string> {
    const clientId = this.getClientId();
    if (!clientId || clientId.includes('YOUR_GOOGLE_CLIENT_ID')) {
      throw new Error("VALID_CLIENT_ID_REQUIRED");
    }

    return new Promise((resolve, reject) => {
      try {
        const client = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: SCOPES,
          callback: (response: any) => {
            if (response.error) {
              reject(new Error(response.error_description || response.error));
              return;
            }
            this.accessToken = response.access_token;
            resolve(response.access_token);
          },
        });
        client.requestAccessToken();
      } catch (err) {
        reject(err);
      }
    });
  }

  async syncContact(contact: Contact): Promise<boolean> {
    if (!this.accessToken) {
      await this.requestToken();
    }

    const personData = {
      names: [{ givenName: contact.name }],
      emailAddresses: contact.email ? [{ value: contact.email, type: 'work' }] : [],
      phoneNumbers: contact.phone ? [{ value: contact.phone, type: 'work' }] : [],
      organizations: (contact.company || contact.position) ? [{
        name: contact.company,
        title: contact.position,
        type: 'work'
      }] : [],
      addresses: contact.address ? [{ streetAddress: contact.address, type: 'work' }] : []
    };

    try {
      const response = await fetch('https://people.googleapis.com/v1/people:createContact', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(personData)
      });

      if (!response.ok) {
        if (response.status === 401) {
          this.accessToken = null;
          return this.syncContact(contact);
        }
        throw new Error(`Failed to sync: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error("Google Sync Error:", error);
      return false;
    }
  }
}

export const googleSync = new GoogleContactsService();
