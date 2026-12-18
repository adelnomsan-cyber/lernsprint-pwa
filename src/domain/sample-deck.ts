/**
 * Original sample content for the seeded demo deck: 30 German/English IT terms
 * used in vocational training and in IT interviews. Written for this project,
 * no third-party list copied.
 */
export interface SampleCard {
  front: string;
  back: string;
  tags: string[];
}

export const SAMPLE_DECK_NAME = 'IT-Grundlagen (Demo)';

export const SAMPLE_CARDS: SampleCard[] = [
  { front: 'die Schnittstelle', back: 'the interface / API', tags: ['programmierung'] },
  { front: 'die Datenbank', back: 'the database', tags: ['datenbank'] },
  { front: 'die Abfrage', back: 'the query', tags: ['datenbank'] },
  { front: 'der Primärschlüssel', back: 'the primary key', tags: ['datenbank'] },
  { front: 'der Fremdschlüssel', back: 'the foreign key', tags: ['datenbank'] },
  { front: 'die Normalisierung', back: 'normalisation (avoiding duplicate data)', tags: ['datenbank'] },
  { front: 'die Transaktion', back: 'the transaction (all-or-nothing change)', tags: ['datenbank'] },
  { front: 'die Verschlüsselung', back: 'encryption', tags: ['sicherheit'] },
  { front: 'die Authentifizierung', back: 'authentication (who are you?)', tags: ['sicherheit'] },
  { front: 'die Autorisierung', back: 'authorisation (what may you do?)', tags: ['sicherheit'] },
  { front: 'die Schwachstelle', back: 'the vulnerability', tags: ['sicherheit'] },
  { front: 'der Angriff', back: 'the attack', tags: ['sicherheit'] },
  { front: 'die Firewall', back: 'the firewall', tags: ['netzwerk', 'sicherheit'] },
  { front: 'das Netzwerk', back: 'the network', tags: ['netzwerk'] },
  { front: 'der Router', back: 'the router', tags: ['netzwerk'] },
  { front: 'der Switch', back: 'the switch', tags: ['netzwerk'] },
  { front: 'die IP-Adresse', back: 'the IP address', tags: ['netzwerk'] },
  { front: 'der Port', back: 'the port', tags: ['netzwerk'] },
  { front: 'die Latenz', back: 'latency', tags: ['netzwerk'] },
  { front: 'die Bandbreite', back: 'bandwidth', tags: ['netzwerk'] },
  { front: 'die Schleife', back: 'the loop', tags: ['programmierung'] },
  { front: 'die Verzweigung', back: 'the branch / conditional', tags: ['programmierung'] },
  { front: 'die Variable', back: 'the variable', tags: ['programmierung'] },
  { front: 'der Datentyp', back: 'the data type', tags: ['programmierung'] },
  { front: 'die Funktion', back: 'the function', tags: ['programmierung'] },
  { front: 'der Fehler', back: 'the error / bug', tags: ['programmierung'] },
  { front: 'die Ausnahme', back: 'the exception', tags: ['programmierung'] },
  { front: 'die Versionierung', back: 'version control', tags: ['programmierung'] },
  { front: 'das Betriebssystem', back: 'the operating system', tags: ['betriebssystem'] },
  { front: 'die Berechtigung', back: 'the permission', tags: ['betriebssystem', 'sicherheit'] },
];

export const SAMPLE_TAGS: string[] = [...new Set(SAMPLE_CARDS.flatMap((card) => card.tags))].sort();
