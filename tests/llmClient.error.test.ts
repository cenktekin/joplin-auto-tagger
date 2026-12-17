import { beforeEach, describe, expect, it, vi } from 'vitest';
import { request as gaxiosRequest } from 'gaxios';
import { completeJson } from '../src/llmClient';

vi.mock('gaxios', () => ({ request: vi.fn() }));

const mockedRequest = vi.mocked(gaxiosRequest);

function respond(status: number, data: unknown) {
  mockedRequest.mockResolvedValueOnce({ status, data } as any);
}

describe('completeJson error paths', () => {
  beforeEach(() => {
    mockedRequest.mockReset();
  });

  it('reports an unreachable gateway on ECONNREFUSED', async () => {
    const err: any = new Error('connect ECONNREFUSED 127.0.0.1:7799');
    err.code = 'ECONNREFUSED';
    mockedRequest.mockRejectedValueOnce(err);

    await expect(completeJson({ prompt: 'hello' })).rejects.toThrow("gateway'e ulaşılamadı");
  });

  it('surfaces the server error message from a 500 payload', async () => {
    respond(500, { error: { message: 'model overloaded' } });

    await expect(completeJson({ prompt: 'hello' })).rejects.toThrow('model overloaded');
  });

  it('falls back to the status-based error when a 500 payload is bare', async () => {
    respond(500, null);

    await expect(completeJson({ prompt: 'hello' })).rejects.toThrow('LLM hatası (500)');
  });

  it('uses the top-level message field when the error envelope is absent', async () => {
    respond(400, { message: 'invalid request' });

    await expect(completeJson({ prompt: 'hello' })).rejects.toThrow('invalid request');
  });

  it('reports an empty response when choices is empty', async () => {
    respond(200, { choices: [] });

    await expect(completeJson({ prompt: 'hello' })).rejects.toThrow('boş yanıt');
  });

  it('reports an empty response when content is an empty string', async () => {
    respond(200, { choices: [{ message: { content: '' } }] });

    await expect(completeJson({ prompt: 'hello' })).rejects.toThrow('boş yanıt');
  });

  it('returns the message content on success without touching the network', async () => {
    respond(200, { choices: [{ message: { content: '{"tags":["alpha"]}' } }] });

    await expect(completeJson({ prompt: 'hello' })).resolves.toBe('{"tags":["alpha"]}');
    expect(mockedRequest).toHaveBeenCalledTimes(1);
  });
});
