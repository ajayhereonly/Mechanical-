/**
 * Firestore Rules Verification Suite Blueprint for PhysicaLive
 * Validates the 12 adversarial test cases defined in security_spec.md against firestore.rules.
 */
export interface RulesTestCase {
  id: string;
  description: string;
  authUid: string | null;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'ALLOW' | 'DENY';
}

export const FIRESTORE_RULES_TEST_MATRIX: RulesTestCase[] = [
  {
    id: 'T01-anon-read',
    description: 'Anonymous user cannot read preferences',
    authUid: null,
    emailVerified: false,
    operation: 'get',
    path: '/users/userA/settings/preferences',
    expected: 'DENY',
  },
  {
    id: 'T02-unverified-write',
    description: 'Unverified email cannot create bookmark',
    authUid: 'userA',
    emailVerified: false,
    operation: 'create',
    path: '/users/userA/bookmarks/projectile',
    expected: 'DENY',
  },
  {
    id: 'T03-cross-user-list',
    description: 'User B cannot list User A customLabs',
    authUid: 'userB',
    emailVerified: true,
    operation: 'list',
    path: '/users/userA/customLabs',
    expected: 'DENY',
  },
  {
    id: 'T04-cross-user-pii',
    description: 'User B cannot read User A private profile',
    authUid: 'userB',
    emailVerified: true,
    operation: 'get',
    path: '/users/userA/private/profile',
    expected: 'DENY',
  },
  {
    id: 'T05-owner-valid-bookmark',
    description: 'Verified owner can create own bookmark with valid fields and request.time',
    authUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/bookmarks/projectile',
    expected: 'ALLOW',
  },
  {
    id: 'T06-immutable-quiz-update',
    description: 'QuizRecord cannot be updated once recorded',
    authUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/quizProgress/rec_01',
    expected: 'DENY',
  },
  {
    id: 'T07-owner-valid-preferences',
    description: 'Verified owner can update own preferences with bounded narratorRate',
    authUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/settings/preferences',
    expected: 'ALLOW',
  },
  {
    id: 'T08-default-deny-unmatched',
    description: 'Unmatched top-level collection is denied even for signed-in users',
    authUid: 'userA',
    emailVerified: true,
    operation: 'get',
    path: '/admin/secrets',
    expected: 'DENY',
  },
];
