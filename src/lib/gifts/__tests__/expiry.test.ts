import {describe,it,expect,vi} from 'vitest';
import {giftExpiryStage,giftMembershipStatus,deliverGiftExpiryChannels} from '../expiry';

const now=Date.parse('2027-01-01T10:00:00Z'),day=86400000;
const at=(offset:number)=>new Date(now+offset).toISOString();
describe('gift expiry and continuation rules',()=>{
  it('starts the ending notice three days before and never after expiry',()=>{
    expect(giftExpiryStage(at(3*day),now)).toBe('ending');
    expect(giftExpiryStage(at(3*day+1),now)).toBeNull();
    expect(giftExpiryStage(at(1),now)).toBe('ending');
    expect(giftExpiryStage(at(0),now)).toBe('ended');
  });
  it('sends the ended notice on expiry with only a one-day catch-up window',()=>{
    expect(giftExpiryStage(at(-day+1),now)).toBe('ended');
    expect(giftExpiryStage(at(-day),now)).toBeNull();
    expect(giftExpiryStage(at(-30*day),now)).toBeNull();
  });
  it('does not message an unclaimed gift or invalid end date',()=>{
    expect(giftExpiryStage(null,now)).toBeNull();
    expect(giftExpiryStage('not a date',now)).toBeNull();
  });
  it('preserves expired gift status without extending access',()=>{
    expect(giftMembershipStatus(at(1),now)).toBe('active');
    expect(giftMembershipStatus(at(0),now)).toBe('expired');
    expect(giftMembershipStatus(at(-day),now)).toBe('expired');
  });
  it('retries email after inbox success without recreating a deleted inbox notice',async()=>{
    const saved={email_done_at:null as string|null,inbox_done_at:null as string|null};
    const email=vi.fn().mockRejectedValueOnce(new Error('email unavailable')).mockImplementation(async()=>{saved.email_done_at=at(0);});
    const inbox=vi.fn().mockImplementation(async()=>{saved.inbox_done_at=at(0);});
    expect(await deliverGiftExpiryChannels(saved,{email,inbox})).toEqual(['email: email unavailable']);
    expect(await deliverGiftExpiryChannels(saved,{email,inbox})).toEqual([]);
    expect(inbox).toHaveBeenCalledTimes(1);expect(email).toHaveBeenCalledTimes(2);
    await deliverGiftExpiryChannels(saved,{email,inbox});expect(email).toHaveBeenCalledTimes(2);
  });
  it('inbox failure does not prevent email delivery and email is not repeated',async()=>{
    const saved={email_done_at:null as string|null,inbox_done_at:null as string|null};
    const email=vi.fn(async()=>{saved.email_done_at=at(0);});
    const inbox=vi.fn().mockRejectedValueOnce(new Error('inbox unavailable')).mockImplementation(async()=>{saved.inbox_done_at=at(0);});
    expect(await deliverGiftExpiryChannels(saved,{email,inbox})).toEqual(['inbox: inbox unavailable']);
    await deliverGiftExpiryChannels(saved,{email,inbox});expect(email).toHaveBeenCalledTimes(1);expect(inbox).toHaveBeenCalledTimes(2);
  });
});