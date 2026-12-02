/**
 * Shared JSDoc typedefs for SYNERGIA API entities (pure JavaScript, no TypeScript).
 */

/**
 * @typedef {Object} UserSession
 * @property {string} id
 * @property {string} email
 * @property {string} platformRole
 * @property {boolean} emailVerified
 * @property {string} username
 * @property {string} displayName
 * @property {string|null} [avatarUrl]
 * @property {string} [availability]
 * @property {string} [experienceLevel]
 * @property {string[]} [preferredRoles]
 * @property {string[]} [skills]
 * @property {number} [profileCompletion]
 */

/**
 * @typedef {Object} SystemCapabilities
 * @property {string} appName
 * @property {string} environment
 * @property {boolean} seedEnabled
 * @property {string} storageMode
 * @property {boolean} emailDeliveryEnabled
 * @property {string} emailProvider
 * @property {boolean} websocketEnabled
 * @property {boolean} sseEnabled
 * @property {string} paymentDisclaimer
 */

/**
 * @typedef {Object} ChallengeCriterion
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {number} maxScore
 * @property {number} weightPercent
 * @property {number} sortOrder
 */

/**
 * @typedef {Object} ChallengeSummary
 * @property {string} id
 * @property {string} slug
 * @property {string} title
 * @property {string} summary
 * @property {string} organizationId
 * @property {string} organizationName
 * @property {string} organizationSlug
 * @property {string} organizationVerificationStatus
 * @property {string} categorySlug
 * @property {string} categoryName
 * @property {string} difficulty
 * @property {string} participationMode
 * @property {string} status
 * @property {boolean} blindEvaluation
 * @property {number} maxTeamSize
 * @property {string|null} [rewardDescription]
 * @property {string|null} [rewardCurrency]
 * @property {number|null} [rewardAmountMinor]
 * @property {string|null} [applicationClosesAt]
 * @property {string|null} [dueAt]
 * @property {string[]} tags
 * @property {Array<{slug: string, name: string, importance: string}>} requiredSkills
 * @property {number} popularityScore
 */

/**
 * @typedef {Object} WorkspaceSummary
 * @property {string} id
 * @property {string} challengeId
 * @property {string} challengeSlug
 * @property {string} challengeTitle
 * @property {string} teamId
 * @property {string} teamName
 * @property {string} title
 * @property {string} status
 * @property {string} myRole
 */

/**
 * @typedef {Object} PageMeta
 * @property {number} page
 * @property {number} size
 * @property {number} totalElements
 * @property {number} totalPages
 */

export const PLATFORM_DEFAULTS = {
  pageSize: 12,
  paymentDisclaimer:
    'Any reward or grant figures listed are informational metadata arranged off-platform by the sponsoring organization. SYNERGIA does not process payments or hold escrow.',
};
