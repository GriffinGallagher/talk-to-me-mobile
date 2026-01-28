// Major US cities by state
export interface USCity {
  city: string;
  state: string;
  stateAbbr: string;
}

export const US_CITIES: USCity[] = [
  // Alabama
  { city: "Birmingham", state: "Alabama", stateAbbr: "AL" },
  { city: "Montgomery", state: "Alabama", stateAbbr: "AL" },
  { city: "Huntsville", state: "Alabama", stateAbbr: "AL" },
  { city: "Mobile", state: "Alabama", stateAbbr: "AL" },
  
  // Alaska
  { city: "Anchorage", state: "Alaska", stateAbbr: "AK" },
  { city: "Fairbanks", state: "Alaska", stateAbbr: "AK" },
  { city: "Juneau", state: "Alaska", stateAbbr: "AK" },
  
  // Arizona
  { city: "Phoenix", state: "Arizona", stateAbbr: "AZ" },
  { city: "Tucson", state: "Arizona", stateAbbr: "AZ" },
  { city: "Mesa", state: "Arizona", stateAbbr: "AZ" },
  { city: "Scottsdale", state: "Arizona", stateAbbr: "AZ" },
  { city: "Tempe", state: "Arizona", stateAbbr: "AZ" },
  
  // Arkansas
  { city: "Little Rock", state: "Arkansas", stateAbbr: "AR" },
  { city: "Fort Smith", state: "Arkansas", stateAbbr: "AR" },
  { city: "Fayetteville", state: "Arkansas", stateAbbr: "AR" },
  
  // California
  { city: "Los Angeles", state: "California", stateAbbr: "CA" },
  { city: "San Francisco", state: "California", stateAbbr: "CA" },
  { city: "San Diego", state: "California", stateAbbr: "CA" },
  { city: "San Jose", state: "California", stateAbbr: "CA" },
  { city: "Sacramento", state: "California", stateAbbr: "CA" },
  { city: "Oakland", state: "California", stateAbbr: "CA" },
  { city: "Fresno", state: "California", stateAbbr: "CA" },
  { city: "Long Beach", state: "California", stateAbbr: "CA" },
  { city: "Bakersfield", state: "California", stateAbbr: "CA" },
  { city: "Anaheim", state: "California", stateAbbr: "CA" },
  { city: "Santa Ana", state: "California", stateAbbr: "CA" },
  { city: "Riverside", state: "California", stateAbbr: "CA" },
  { city: "Irvine", state: "California", stateAbbr: "CA" },
  
  // Colorado
  { city: "Denver", state: "Colorado", stateAbbr: "CO" },
  { city: "Colorado Springs", state: "Colorado", stateAbbr: "CO" },
  { city: "Aurora", state: "Colorado", stateAbbr: "CO" },
  { city: "Boulder", state: "Colorado", stateAbbr: "CO" },
  { city: "Fort Collins", state: "Colorado", stateAbbr: "CO" },
  
  // Connecticut
  { city: "Hartford", state: "Connecticut", stateAbbr: "CT" },
  { city: "New Haven", state: "Connecticut", stateAbbr: "CT" },
  { city: "Stamford", state: "Connecticut", stateAbbr: "CT" },
  { city: "Bridgeport", state: "Connecticut", stateAbbr: "CT" },
  
  // Delaware
  { city: "Wilmington", state: "Delaware", stateAbbr: "DE" },
  { city: "Dover", state: "Delaware", stateAbbr: "DE" },
  { city: "Newark", state: "Delaware", stateAbbr: "DE" },
  
  // Florida
  { city: "Miami", state: "Florida", stateAbbr: "FL" },
  { city: "Orlando", state: "Florida", stateAbbr: "FL" },
  { city: "Tampa", state: "Florida", stateAbbr: "FL" },
  { city: "Jacksonville", state: "Florida", stateAbbr: "FL" },
  { city: "Fort Lauderdale", state: "Florida", stateAbbr: "FL" },
  { city: "St. Petersburg", state: "Florida", stateAbbr: "FL" },
  { city: "Tallahassee", state: "Florida", stateAbbr: "FL" },
  { city: "West Palm Beach", state: "Florida", stateAbbr: "FL" },
  
  // Georgia
  { city: "Atlanta", state: "Georgia", stateAbbr: "GA" },
  { city: "Savannah", state: "Georgia", stateAbbr: "GA" },
  { city: "Augusta", state: "Georgia", stateAbbr: "GA" },
  { city: "Columbus", state: "Georgia", stateAbbr: "GA" },
  { city: "Macon", state: "Georgia", stateAbbr: "GA" },
  
  // Hawaii
  { city: "Honolulu", state: "Hawaii", stateAbbr: "HI" },
  { city: "Pearl City", state: "Hawaii", stateAbbr: "HI" },
  { city: "Hilo", state: "Hawaii", stateAbbr: "HI" },
  
  // Idaho
  { city: "Boise", state: "Idaho", stateAbbr: "ID" },
  { city: "Meridian", state: "Idaho", stateAbbr: "ID" },
  { city: "Idaho Falls", state: "Idaho", stateAbbr: "ID" },
  
  // Illinois
  { city: "Chicago", state: "Illinois", stateAbbr: "IL" },
  { city: "Springfield", state: "Illinois", stateAbbr: "IL" },
  { city: "Aurora", state: "Illinois", stateAbbr: "IL" },
  { city: "Naperville", state: "Illinois", stateAbbr: "IL" },
  { city: "Rockford", state: "Illinois", stateAbbr: "IL" },
  
  // Indiana
  { city: "Indianapolis", state: "Indiana", stateAbbr: "IN" },
  { city: "Fort Wayne", state: "Indiana", stateAbbr: "IN" },
  { city: "Evansville", state: "Indiana", stateAbbr: "IN" },
  { city: "South Bend", state: "Indiana", stateAbbr: "IN" },
  
  // Iowa
  { city: "Des Moines", state: "Iowa", stateAbbr: "IA" },
  { city: "Cedar Rapids", state: "Iowa", stateAbbr: "IA" },
  { city: "Davenport", state: "Iowa", stateAbbr: "IA" },
  { city: "Iowa City", state: "Iowa", stateAbbr: "IA" },
  
  // Kansas
  { city: "Wichita", state: "Kansas", stateAbbr: "KS" },
  { city: "Kansas City", state: "Kansas", stateAbbr: "KS" },
  { city: "Topeka", state: "Kansas", stateAbbr: "KS" },
  { city: "Overland Park", state: "Kansas", stateAbbr: "KS" },
  
  // Kentucky
  { city: "Louisville", state: "Kentucky", stateAbbr: "KY" },
  { city: "Lexington", state: "Kentucky", stateAbbr: "KY" },
  { city: "Bowling Green", state: "Kentucky", stateAbbr: "KY" },
  
  // Louisiana
  { city: "New Orleans", state: "Louisiana", stateAbbr: "LA" },
  { city: "Baton Rouge", state: "Louisiana", stateAbbr: "LA" },
  { city: "Shreveport", state: "Louisiana", stateAbbr: "LA" },
  { city: "Lafayette", state: "Louisiana", stateAbbr: "LA" },
  
  // Maine
  { city: "Portland", state: "Maine", stateAbbr: "ME" },
  { city: "Bangor", state: "Maine", stateAbbr: "ME" },
  { city: "Augusta", state: "Maine", stateAbbr: "ME" },
  
  // Maryland
  { city: "Baltimore", state: "Maryland", stateAbbr: "MD" },
  { city: "Annapolis", state: "Maryland", stateAbbr: "MD" },
  { city: "Silver Spring", state: "Maryland", stateAbbr: "MD" },
  { city: "Rockville", state: "Maryland", stateAbbr: "MD" },
  
  // Massachusetts
  { city: "Boston", state: "Massachusetts", stateAbbr: "MA" },
  { city: "Cambridge", state: "Massachusetts", stateAbbr: "MA" },
  { city: "Worcester", state: "Massachusetts", stateAbbr: "MA" },
  { city: "Springfield", state: "Massachusetts", stateAbbr: "MA" },
  
  // Michigan
  { city: "Detroit", state: "Michigan", stateAbbr: "MI" },
  { city: "Grand Rapids", state: "Michigan", stateAbbr: "MI" },
  { city: "Ann Arbor", state: "Michigan", stateAbbr: "MI" },
  { city: "Lansing", state: "Michigan", stateAbbr: "MI" },
  
  // Minnesota
  { city: "Minneapolis", state: "Minnesota", stateAbbr: "MN" },
  { city: "St. Paul", state: "Minnesota", stateAbbr: "MN" },
  { city: "Rochester", state: "Minnesota", stateAbbr: "MN" },
  { city: "Duluth", state: "Minnesota", stateAbbr: "MN" },
  
  // Mississippi
  { city: "Jackson", state: "Mississippi", stateAbbr: "MS" },
  { city: "Gulfport", state: "Mississippi", stateAbbr: "MS" },
  { city: "Biloxi", state: "Mississippi", stateAbbr: "MS" },
  
  // Missouri
  { city: "Kansas City", state: "Missouri", stateAbbr: "MO" },
  { city: "St. Louis", state: "Missouri", stateAbbr: "MO" },
  { city: "Springfield", state: "Missouri", stateAbbr: "MO" },
  { city: "Columbia", state: "Missouri", stateAbbr: "MO" },
  
  // Montana
  { city: "Billings", state: "Montana", stateAbbr: "MT" },
  { city: "Missoula", state: "Montana", stateAbbr: "MT" },
  { city: "Great Falls", state: "Montana", stateAbbr: "MT" },
  
  // Nebraska
  { city: "Omaha", state: "Nebraska", stateAbbr: "NE" },
  { city: "Lincoln", state: "Nebraska", stateAbbr: "NE" },
  { city: "Bellevue", state: "Nebraska", stateAbbr: "NE" },
  
  // Nevada
  { city: "Las Vegas", state: "Nevada", stateAbbr: "NV" },
  { city: "Reno", state: "Nevada", stateAbbr: "NV" },
  { city: "Henderson", state: "Nevada", stateAbbr: "NV" },
  
  // New Hampshire
  { city: "Manchester", state: "New Hampshire", stateAbbr: "NH" },
  { city: "Nashua", state: "New Hampshire", stateAbbr: "NH" },
  { city: "Concord", state: "New Hampshire", stateAbbr: "NH" },
  
  // New Jersey
  { city: "Newark", state: "New Jersey", stateAbbr: "NJ" },
  { city: "Jersey City", state: "New Jersey", stateAbbr: "NJ" },
  { city: "Paterson", state: "New Jersey", stateAbbr: "NJ" },
  { city: "Trenton", state: "New Jersey", stateAbbr: "NJ" },
  { city: "Atlantic City", state: "New Jersey", stateAbbr: "NJ" },
  
  // New Mexico
  { city: "Albuquerque", state: "New Mexico", stateAbbr: "NM" },
  { city: "Santa Fe", state: "New Mexico", stateAbbr: "NM" },
  { city: "Las Cruces", state: "New Mexico", stateAbbr: "NM" },
  
  // New York
  { city: "New York", state: "New York", stateAbbr: "NY" },
  { city: "Buffalo", state: "New York", stateAbbr: "NY" },
  { city: "Rochester", state: "New York", stateAbbr: "NY" },
  { city: "Syracuse", state: "New York", stateAbbr: "NY" },
  { city: "Albany", state: "New York", stateAbbr: "NY" },
  { city: "Yonkers", state: "New York", stateAbbr: "NY" },
  
  // North Carolina
  { city: "Charlotte", state: "North Carolina", stateAbbr: "NC" },
  { city: "Raleigh", state: "North Carolina", stateAbbr: "NC" },
  { city: "Durham", state: "North Carolina", stateAbbr: "NC" },
  { city: "Greensboro", state: "North Carolina", stateAbbr: "NC" },
  { city: "Winston-Salem", state: "North Carolina", stateAbbr: "NC" },
  
  // North Dakota
  { city: "Fargo", state: "North Dakota", stateAbbr: "ND" },
  { city: "Bismarck", state: "North Dakota", stateAbbr: "ND" },
  { city: "Grand Forks", state: "North Dakota", stateAbbr: "ND" },
  
  // Ohio
  { city: "Columbus", state: "Ohio", stateAbbr: "OH" },
  { city: "Cleveland", state: "Ohio", stateAbbr: "OH" },
  { city: "Cincinnati", state: "Ohio", stateAbbr: "OH" },
  { city: "Toledo", state: "Ohio", stateAbbr: "OH" },
  { city: "Akron", state: "Ohio", stateAbbr: "OH" },
  { city: "Dayton", state: "Ohio", stateAbbr: "OH" },
  
  // Oklahoma
  { city: "Oklahoma City", state: "Oklahoma", stateAbbr: "OK" },
  { city: "Tulsa", state: "Oklahoma", stateAbbr: "OK" },
  { city: "Norman", state: "Oklahoma", stateAbbr: "OK" },
  
  // Oregon
  { city: "Portland", state: "Oregon", stateAbbr: "OR" },
  { city: "Salem", state: "Oregon", stateAbbr: "OR" },
  { city: "Eugene", state: "Oregon", stateAbbr: "OR" },
  { city: "Bend", state: "Oregon", stateAbbr: "OR" },
  
  // Pennsylvania
  { city: "Philadelphia", state: "Pennsylvania", stateAbbr: "PA" },
  { city: "Pittsburgh", state: "Pennsylvania", stateAbbr: "PA" },
  { city: "Harrisburg", state: "Pennsylvania", stateAbbr: "PA" },
  { city: "Allentown", state: "Pennsylvania", stateAbbr: "PA" },
  
  // Rhode Island
  { city: "Providence", state: "Rhode Island", stateAbbr: "RI" },
  { city: "Warwick", state: "Rhode Island", stateAbbr: "RI" },
  { city: "Cranston", state: "Rhode Island", stateAbbr: "RI" },
  
  // South Carolina
  { city: "Charleston", state: "South Carolina", stateAbbr: "SC" },
  { city: "Columbia", state: "South Carolina", stateAbbr: "SC" },
  { city: "Greenville", state: "South Carolina", stateAbbr: "SC" },
  { city: "Myrtle Beach", state: "South Carolina", stateAbbr: "SC" },
  
  // South Dakota
  { city: "Sioux Falls", state: "South Dakota", stateAbbr: "SD" },
  { city: "Rapid City", state: "South Dakota", stateAbbr: "SD" },
  { city: "Pierre", state: "South Dakota", stateAbbr: "SD" },
  
  // Tennessee
  { city: "Nashville", state: "Tennessee", stateAbbr: "TN" },
  { city: "Memphis", state: "Tennessee", stateAbbr: "TN" },
  { city: "Knoxville", state: "Tennessee", stateAbbr: "TN" },
  { city: "Chattanooga", state: "Tennessee", stateAbbr: "TN" },
  
  // Texas
  { city: "Houston", state: "Texas", stateAbbr: "TX" },
  { city: "Dallas", state: "Texas", stateAbbr: "TX" },
  { city: "San Antonio", state: "Texas", stateAbbr: "TX" },
  { city: "Austin", state: "Texas", stateAbbr: "TX" },
  { city: "Fort Worth", state: "Texas", stateAbbr: "TX" },
  { city: "El Paso", state: "Texas", stateAbbr: "TX" },
  { city: "Arlington", state: "Texas", stateAbbr: "TX" },
  { city: "Plano", state: "Texas", stateAbbr: "TX" },
  
  // Utah
  { city: "Salt Lake City", state: "Utah", stateAbbr: "UT" },
  { city: "Provo", state: "Utah", stateAbbr: "UT" },
  { city: "Ogden", state: "Utah", stateAbbr: "UT" },
  { city: "West Valley City", state: "Utah", stateAbbr: "UT" },
  
  // Vermont
  { city: "Burlington", state: "Vermont", stateAbbr: "VT" },
  { city: "Montpelier", state: "Vermont", stateAbbr: "VT" },
  { city: "Rutland", state: "Vermont", stateAbbr: "VT" },
  
  // Virginia
  { city: "Virginia Beach", state: "Virginia", stateAbbr: "VA" },
  { city: "Norfolk", state: "Virginia", stateAbbr: "VA" },
  { city: "Richmond", state: "Virginia", stateAbbr: "VA" },
  { city: "Arlington", state: "Virginia", stateAbbr: "VA" },
  { city: "Alexandria", state: "Virginia", stateAbbr: "VA" },
  
  // Washington
  { city: "Seattle", state: "Washington", stateAbbr: "WA" },
  { city: "Spokane", state: "Washington", stateAbbr: "WA" },
  { city: "Tacoma", state: "Washington", stateAbbr: "WA" },
  { city: "Bellevue", state: "Washington", stateAbbr: "WA" },
  { city: "Olympia", state: "Washington", stateAbbr: "WA" },
  
  // Washington D.C.
  { city: "Washington", state: "District of Columbia", stateAbbr: "DC" },
  
  // West Virginia
  { city: "Charleston", state: "West Virginia", stateAbbr: "WV" },
  { city: "Huntington", state: "West Virginia", stateAbbr: "WV" },
  { city: "Morgantown", state: "West Virginia", stateAbbr: "WV" },
  
  // Wisconsin
  { city: "Milwaukee", state: "Wisconsin", stateAbbr: "WI" },
  { city: "Madison", state: "Wisconsin", stateAbbr: "WI" },
  { city: "Green Bay", state: "Wisconsin", stateAbbr: "WI" },
  
  // Wyoming
  { city: "Cheyenne", state: "Wyoming", stateAbbr: "WY" },
  { city: "Casper", state: "Wyoming", stateAbbr: "WY" },
  { city: "Laramie", state: "Wyoming", stateAbbr: "WY" },
];

// Helper function to format city display
export function formatCityDisplay(city: USCity): string {
  return `${city.city}, ${city.stateAbbr}`;
}

// Helper function to search cities
export function searchCities(query: string): USCity[] {
  if (!query.trim()) return [];
  
  const normalizedQuery = query.toLowerCase().trim();
  
  return US_CITIES.filter(city => {
    const cityMatch = city.city.toLowerCase().includes(normalizedQuery);
    const stateMatch = city.state.toLowerCase().includes(normalizedQuery);
    const abbrMatch = city.stateAbbr.toLowerCase().includes(normalizedQuery);
    const fullMatch = `${city.city}, ${city.stateAbbr}`.toLowerCase().includes(normalizedQuery);
    
    return cityMatch || stateMatch || abbrMatch || fullMatch;
  }).slice(0, 10); // Limit to 10 results
}
