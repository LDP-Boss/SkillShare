export type AppErrorCode =
  | 'ERR_CREDIT_ESCROW'
  | 'ERR_TEACHER_BLOCKED'
  | 'ERR_SESSION_STATE'
  | 'ERR_PUSH_PERMISSION'
  | 'ERR_REALTIME_DROP'
  | 'ERR_AUTH'
  | 'ERR_VALIDATION'
  | 'ERR_UNKNOWN';

export type ErrorSeverity = 'toast' | 'blocking';

export interface ErrorContextMetadata {
  table?: string;
  rpc?: string;
  route?: string;
  session_id?: string | null;
  user_id?: string | null;
  severity?: ErrorSeverity;
  httpStatus?: number | string;
  extra?: Record<string, unknown>;
}

export interface StandardizedAppError {
  id: string;
  code: AppErrorCode;
  title: string;
  humanMessage: string;
  actionHint: string;
  severity: ErrorSeverity;
  timestampUtc: string;
  pgOrHttpStatus: string;
  sourceTarget: string;
  activeRoute: string;
  sessionId: string | null;
  userId: string | null;
  rawMessage: string;
  stackTrace: string;
  debugPayload: Record<string, unknown>;
}

interface ErrorDescriptor {
  title: string;
  humanMessage: string;
  actionHint: string;
  defaultSeverity: ErrorSeverity;
}

const ERROR_REGISTRY: Record<AppErrorCode, ErrorDescriptor> = {
  ERR_CREDIT_ESCROW: {
    title: 'Not Enough Credits',
    humanMessage:
      'Your wallet does not have enough available credits to reserve this class.',
    actionHint:
      'Pick a shorter class duration or teach a class to earn more credits (30 mins = 1.0 credit).',
    defaultSeverity: 'blocking',
  },
  ERR_TEACHER_BLOCKED: {
    title: 'Access Restricted by Mentor',
    humanMessage:
      'This mentor has permanently blocked interactions, bookings, and messages with your account.',
    actionHint: 'Explore other verified mentors in the Discover tab.',
    defaultSeverity: 'blocking',
  },
  ERR_SESSION_STATE: {
    title: 'Class Action Unavailable',
    humanMessage:
      'This class was already updated, cancelled, or completed.',
    actionHint: 'Refresh your Schedule view to see the latest status.',
    defaultSeverity: 'blocking',
  },
  ERR_PUSH_PERMISSION: {
    title: 'Notifications Not Enabled',
    humanMessage:
      'Notifications could not be turned on for this browser or device.',
    actionHint:
      'Allow notifications in your browser settings or install the app to your Home Screen first.',
    defaultSeverity: 'toast',
  },
  ERR_REALTIME_DROP: {
    title: 'Live Connection Interrupted',
    humanMessage:
      'Live updates dropped temporarily. Messages may take a moment to appear.',
    actionHint: 'Check your network connection; Skill Share will reconnect automatically.',
    defaultSeverity: 'toast',
  },
  ERR_AUTH: {
    title: 'Sign-In Error',
    humanMessage: 'We could not verify your sign-in session or code.',
    actionHint: 'Request a fresh 6-digit email code or sign in again with Google.',
    defaultSeverity: 'blocking',
  },
  ERR_VALIDATION: {
    title: 'Check Your Input',
    humanMessage: 'One or more required fields are missing or invalid.',
    actionHint: 'Review the highlighted details and try again.',
    defaultSeverity: 'toast',
  },
  ERR_UNKNOWN: {
    title: 'Unexpected Error',
    humanMessage: 'Something went wrong while talking to Skill Share services.',
    actionHint: 'Retry the action or reload the app if the issue persists.',
    defaultSeverity: 'toast',
  },
};

type ErrorListener = (error: StandardizedAppError) => void;
const listeners = new Set<ErrorListener>();

export function subscribeToAppErrors(listener: ErrorListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isDebugDrawerVisible(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    return params.get('debug') === '1';
  }
  return false;
}

export function inferAppErrorCode(
  fallbackCode: AppErrorCode,
  rawError: unknown
): AppErrorCode {
  const message = extractRawMessage(rawError);
  if (message.includes('ERR_CREDIT_ESCROW')) return 'ERR_CREDIT_ESCROW';
  if (message.includes('ERR_TEACHER_BLOCKED')) return 'ERR_TEACHER_BLOCKED';
  if (message.includes('ERR_SESSION_STATE')) return 'ERR_SESSION_STATE';
  if (message.includes('ERR_PUSH_PERMISSION')) return 'ERR_PUSH_PERMISSION';
  if (message.includes('ERR_REALTIME_DROP')) return 'ERR_REALTIME_DROP';
  return fallbackCode;
}

function extractRawMessage(rawError: unknown): string {
  if (!rawError) return 'Unknown error';
  if (typeof rawError === 'string') return rawError;
  if (rawError instanceof Error) return rawError.message;
  if (typeof rawError === 'object' && 'message' in rawError) {
    return String((rawError as { message: unknown }).message);
  }
  try {
    return JSON.stringify(rawError);
  } catch {
    return String(rawError);
  }
}

function extractStatus(rawError: unknown, explicitStatus?: number | string): string {
  if (explicitStatus !== undefined) return String(explicitStatus);
  if (rawError && typeof rawError === 'object') {
    const obj = rawError as Record<string, unknown>;
    if (obj.code) return String(obj.code);
    if (obj.status) return String(obj.status);
    if (obj.statusCode) return String(obj.statusCode);
  }
  return 'CLIENT';
}

export function notifyError(
  code: AppErrorCode,
  rawError: unknown,
  context: ErrorContextMetadata = {}
): StandardizedAppError {
  const resolvedCode = inferAppErrorCode(code, rawError);
  const descriptor = ERROR_REGISTRY[resolvedCode] || ERROR_REGISTRY.ERR_UNKNOWN;
  const rawMessage = extractRawMessage(rawError);
  const stackTrace =
    rawError instanceof Error && rawError.stack
      ? rawError.stack
      : new Error(rawMessage).stack || '';

  const timestampUtc = new Date().toISOString();
  const activeRoute =
    context.route ||
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`
      : '/');
  const sourceTarget = context.rpc
    ? `rpc:${context.rpc}`
    : context.table
      ? `table:${context.table}`
      : 'client';
  const pgOrHttpStatus = extractStatus(rawError, context.httpStatus);
  const severity = context.severity || descriptor.defaultSeverity;

  // Clean Postgres exception prefix when surfacing details
  const cleanedDetail = rawMessage.replace(/^ERR_[A-Z_]+:\s*/i, '').trim();
  const humanMessage =
    cleanedDetail && cleanedDetail !== 'Unknown error' && resolvedCode !== 'ERR_UNKNOWN'
      ? cleanedDetail
      : descriptor.humanMessage;

  const payload: StandardizedAppError = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    code: resolvedCode,
    title: descriptor.title,
    humanMessage,
    actionHint: descriptor.actionHint,
    severity,
    timestampUtc,
    pgOrHttpStatus,
    sourceTarget,
    activeRoute,
    sessionId: context.session_id ?? null,
    userId: context.user_id ?? null,
    rawMessage,
    stackTrace,
    debugPayload: {
      app_error_code: resolvedCode,
      status: pgOrHttpStatus,
      target: sourceTarget,
      route: activeRoute,
      session_id: context.session_id ?? null,
      user_id: context.user_id ?? null,
      timestamp_utc: timestampUtc,
      raw_message: rawMessage,
      extra: context.extra ?? null,
      stack: stackTrace,
    },
  };

  listeners.forEach((listener) => listener(payload));
  return payload;
}

export interface SuccessToastPayload {
  id: string;
  title: string;
  message: string;
}

type SuccessListener = (toast: SuccessToastPayload) => void;
const successListeners = new Set<SuccessListener>();

export function subscribeToSuccessToasts(listener: SuccessListener): () => void {
  successListeners.add(listener);
  return () => {
    successListeners.delete(listener);
  };
}

export function notifySuccess(
  title: string,
  message = ''
): SuccessToastPayload {
  const payload: SuccessToastPayload = {
    id: `ok-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    message,
  };
  successListeners.forEach((listener) => listener(payload));
  return payload;
}
