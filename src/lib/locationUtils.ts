/**
 * Maps internal location names to their display names for documents and client portals
 */
export const getDisplayLocation = (location: string): string => {
  const locationMap: Record<string, string> = {
    'Leerdam': 'EWP Paneelbouw Utrecht',
    'Leerdam (PM)': 'EWP Paneelbouw Utrecht',
    'Naaldwijk': 'EWP Paneelbouw Den Haag',
    'Naaldwijk (PD)': 'EWP Paneelbouw Den Haag',
    'Naaldwijk (PW)': 'EWP Paneelbouw Den Haag',
    'Rotterdam': 'EWP Paneelbouw Rotterdam'
  };

  return locationMap[location] || location;
};

export interface CompanyContact {
  name: string;
  address: string;
  phone: string;
}

const UTRECHT_CONTACT: CompanyContact = {
  name: 'EWP Paneelbouw Utrecht',
  address: 'Gildenstraat 28, 4143 HS Leerdam',
  phone: '085-0477750',
};

const DEN_HAAG_CONTACT: CompanyContact = {
  name: 'EWP Paneelbouw Den Haag',
  address: 'Ambachtstraat 6-D, 2671 CN Naaldwijk',
  phone: '085-0477750',
};

const ROTTERDAM_CONTACT: CompanyContact = {
  name: 'EWP Paneelbouw Rotterdam',
  address: 'Schaapherderweg 17M, 2988 CK Ridderkerk',
  phone: '085 047 7750',
};

const DEN_HAAG_LOCATIONS = ['Naaldwijk', 'Naaldwijk (PD)', 'Naaldwijk (PW)', 'Den Haag'];
const ROTTERDAM_LOCATIONS = ['Rotterdam', 'Rotterdam (2P)', 'Rotterdam (PR)'];
export const isRotterdamLocation = (location?: string): boolean =>
  !!location && ROTTERDAM_LOCATIONS.includes(location);

export const getCompanyContact = (location: string | undefined): CompanyContact => {
  if (location && DEN_HAAG_LOCATIONS.includes(location)) return DEN_HAAG_CONTACT;
  if (location && ROTTERDAM_LOCATIONS.includes(location)) return ROTTERDAM_CONTACT;
  return UTRECHT_CONTACT;
};

/**
 * Checks if a user has access to a project based on location.
 * Handles backward compatibility:
 * - users with "Naaldwijk" can see both "Naaldwijk (PD)" and "Naaldwijk (PW)" projects
 * - users with "Rotterdam" can see "Rotterdam (PR)" projects
 * Also checks if the project is shared with any of the user's locations
 */
// These users only see their exact assigned locations, without the regional extras below
const STRICT_LOCATION_USERS = ['Alec Werkhoven'];

export const hasLocationAccess = (
  projectLocation: string | undefined,
  userAssignedLocations: string[] | undefined,
  projectSharedLocations?: Array<{ location: string }>,
  username?: string
): boolean => {
  if (!projectLocation || !userAssignedLocations || userAssignedLocations.length === 0) {
    return true;
  }

  // Check for exact match with primary location
  if (userAssignedLocations.includes(projectLocation)) {
    return true;
  }

  if (username && STRICT_LOCATION_USERS.includes(username)) {
    return hasSharedLocationAccess(userAssignedLocations, projectSharedLocations);
  }

  // Backward compatibility: if user has "Leerdam", they can see Leerdam (PM) projects
  if (projectLocation === 'Leerdam (PM)' && userAssignedLocations.includes('Leerdam')) {
    return true;
  }

  // Users with "Leerdam" or "Leerdam (PM)" can see Utrecht projects (same region)
  if (projectLocation === 'Utrecht' && 
      (userAssignedLocations.includes('Leerdam') || userAssignedLocations.includes('Leerdam (PM)'))) {
    return true;
  }

  // Users with "Leerdam" or "Leerdam (PM)" can see Arnhem projects (same region)
  if (projectLocation === 'Arnhem' && 
      (userAssignedLocations.includes('Leerdam') || userAssignedLocations.includes('Leerdam (PM)'))) {
    return true;
  }

  // Users with "Leerdam" or "Leerdam (PM)" can see Service projects (same region)
  if (projectLocation === 'Service' && 
      (userAssignedLocations.includes('Leerdam') || userAssignedLocations.includes('Leerdam (PM)'))) {
    return true;
  }

  // Backward compatibility: if user has "Naaldwijk", they can see both PD and PW variants
  if ((projectLocation === 'Naaldwijk (PD)' || projectLocation === 'Naaldwijk (PW)') &&
      userAssignedLocations.includes('Naaldwijk')) {
    return true;
  }

  // Backward compatibility: if user has "Rotterdam", they can see Rotterdam (PR)
  if (projectLocation === 'Rotterdam (PR)' && userAssignedLocations.includes('Rotterdam')) {
    return true;
  }

  // Den Haag (1P) belongs to the Naaldwijk region
  if (projectLocation === 'Den Haag' &&
      userAssignedLocations.some(loc => loc.startsWith('Naaldwijk'))) {
    return true;
  }

  // Rotterdam (2P) belongs to the Rotterdam / Naaldwijk region
  if (projectLocation === 'Rotterdam (2P)' &&
      userAssignedLocations.some(loc => loc.startsWith('Rotterdam') || loc.startsWith('Naaldwijk'))) {
    return true;
  }

  return hasSharedLocationAccess(userAssignedLocations, projectSharedLocations);
};

const hasSharedLocationAccess = (
  userAssignedLocations: string[],
  projectSharedLocations?: Array<{ location: string }>
): boolean => {
  if (projectSharedLocations && projectSharedLocations.length > 0) {
    const sharedLocationNames = projectSharedLocations.map(sl => sl.location);
    console.log('🔍 SHARING: Checking shared locations:', sharedLocationNames, 'against user locations:', userAssignedLocations);

    const hasSharedAccess = userAssignedLocations.some(userLoc => {
      // Direct match
      if (sharedLocationNames.includes(userLoc)) {
        console.log('✅ SHARING: Direct match found for', userLoc);
        return true;
      }

      // Backward compatibility for shared locations
      // If project is shared with "Naaldwijk", users with "Naaldwijk (PD)" or "Naaldwijk (PW)" can access
      if ((userLoc === 'Naaldwijk (PD)' || userLoc === 'Naaldwijk (PW)') &&
          sharedLocationNames.includes('Naaldwijk')) {
        console.log('✅ SHARING: Naaldwijk variant match found for', userLoc);
        return true;
      }

      // If project is shared with "Leerdam", users with "Leerdam (PM)" can access
      if (userLoc === 'Leerdam (PM)' && sharedLocationNames.includes('Leerdam')) {
        console.log('✅ SHARING: Leerdam variant match found for', userLoc);
        return true;
      }

      return false;
    });

    if (hasSharedAccess) {
      console.log('✅ SHARING: Access granted via shared location');
      return true;
    } else {
      console.log('❌ SHARING: No shared location match found');
    }
  }

  return false;
};
