import { AccessToken } from 'livekit-server-sdk';

export type AcademyRoomGrant = {
  roomName: string;
  identity: string;
  displayName: string;
  canPublish: boolean;
  canSubscribe: boolean;
  canPublishData?: boolean;
};

/**
 * Call only on the server after validating the user's session, room membership,
 * child/guardian consent, and the role-specific media permissions.
 * Never accept identity, roomName, or grants directly from an untrusted client.
 */
export async function createAcademyRoomToken(input: AcademyRoomGrant): Promise<string> {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) throw new Error('LiveKit server credentials are not configured.');

  const token = new AccessToken(apiKey, apiSecret, {
    identity: input.identity,
    name: input.displayName,
    ttl: '10m',
  });
  token.addGrant({
    roomJoin: true,
    room: input.roomName,
    canPublish: input.canPublish,
    canSubscribe: input.canSubscribe,
    canPublishData: input.canPublishData ?? true,
  });
  return token.toJwt();
}
