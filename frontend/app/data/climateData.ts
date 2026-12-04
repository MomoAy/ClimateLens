
export interface ClimateRecord {
  country: string;
  temperature: number;
  rainfall: number;
}

export const climateData: ClimateRecord[] = [
  { country: "Latvia", temperature: 8.2, rainfall: 650 },
  { country: "India", temperature: 25.4, rainfall: 1083 },
  { country: "France", temperature: 12.7, rainfall: 867 },
  { country: "Germany", temperature: 10.5, rainfall: 700 },
  { country: "Japan", temperature: 15.3, rainfall: 1668 },
];
