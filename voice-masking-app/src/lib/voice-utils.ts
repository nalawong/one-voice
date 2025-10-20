export interface Voice {
  name: string;
  gender: string;
  language: string;
  country: string;
  categories: string;
  personalities: string;
  sample: string;
}

export function parseCSV(csvText: string): Voice[] {
  const lines = csvText.trim().split('\n');
  const voices: Voice[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    // Simple CSV parser that handles quoted fields
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    
    if (values.length >= 7) {
      voices.push({
        name: values[0],
        gender: values[1],
        language: values[2],
        country: values[3],
        categories: values[4],
        personalities: values[5],
        sample: values[6]
      });
    }
  }

  return voices;
}

export function filterVoices(voices: Voice[], searchQuery: string): Voice[] {
  if (!searchQuery.trim()) {
    return voices;
  }

  const query = searchQuery.toLowerCase();
  return voices.filter(voice => 
    voice.name.toLowerCase().includes(query) ||
    voice.gender.toLowerCase().includes(query) ||
    voice.language.toLowerCase().includes(query) ||
    voice.country.toLowerCase().includes(query) ||
    voice.categories.toLowerCase().includes(query) ||
    voice.personalities.toLowerCase().includes(query)
  );
}

export function getAvatarUrl(name: string): string {
  // Use Unsplash API to get a random portrait
  const seed = name.replace(/\s+/g, '').toLowerCase();
  return `https://source.unsplash.com/150x150/?portrait,headshot&seed=${seed}`;
}
