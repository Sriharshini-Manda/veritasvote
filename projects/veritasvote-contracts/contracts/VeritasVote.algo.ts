import { Contract } from '@algorandfoundation/tealscript';

export type PollData = {
  question: string;
  option1: string;
  option2: string;
  option3: string;
  option4: string;
  votes1: uint64;
  votes2: uint64;
  votes3: uint64;
  votes4: uint64;
  startTime: uint64;
  endTime: uint64;
  requiredAsset: uint64;
  creator: Address;
  isActive: boolean;
};

export class VeritasVote extends Contract {
  enrollmentWindowStart = GlobalStateKey<uint64>();
  enrollmentWindowEnd = GlobalStateKey<uint64>();
  pollCount = GlobalStateKey<uint64>();

  enrolledVoters = BoxMap<Address, boolean>();
  polls = BoxMap<uint64, PollData>();
  hasVoted = BoxMap<bytes, boolean>();

  bootstrap(enrollStart: uint64, enrollEnd: uint64): void {
    assert(this.txn.sender === this.app.creator);
    assert(this.enrollmentWindowStart.value === 0);

    this.enrollmentWindowStart.value = enrollStart;
    this.enrollmentWindowEnd.value = enrollEnd;
    this.pollCount.value = 0;
  }

  enrollStudent(studentWallet: Address): void {
    assert(this.txn.sender === this.app.creator);
    assert(globals.latestTimestamp >= this.enrollmentWindowStart.value, 'Enrollment window has not started');
    assert(globals.latestTimestamp <= this.enrollmentWindowEnd.value, 'Enrollment window is closed');

    this.enrolledVoters(studentWallet).value = true;
  }

  createPoll(
    question: string,
    option1: string,
    option2: string,
    option3: string,
    option4: string,
    durationSeconds: uint64,
    requiredAssetId: uint64
  ): uint64 {
    assert(this.txn.sender === this.app.creator);

    const pollId = this.pollCount.value;

    const pollData: PollData = {
      question: question,
      option1: option1,
      option2: option2,
      option3: option3,
      option4: option4,
      votes1: 0,
      votes2: 0,
      votes3: 0,
      votes4: 0,
      startTime: globals.latestTimestamp,
      endTime: globals.latestTimestamp + durationSeconds,
      requiredAsset: requiredAssetId,
      creator: this.txn.sender,
      isActive: true,
    };

    this.polls(pollId).value = pollData;
    this.pollCount.value = pollId + 1;

    return pollId;
  }

  castVote(pollId: uint64, optionIndex: uint64): void {
    assert(this.enrolledVoters(this.txn.sender).exists, 'Not enrolled');

    const poll = this.polls(pollId).value;
    assert(this.txn.sender.assetBalance(poll.requiredAsset) >= 1, 'No VVOTE token');

    const key = itob(pollId) + this.txn.sender;
    assert(!this.hasVoted(key).exists, 'Already voted');

    assert(poll.isActive === true, 'Poll is not active');
    assert(globals.latestTimestamp >= poll.startTime && globals.latestTimestamp <= poll.endTime, 'Outside voting window');

    this.hasVoted(key).value = true;

    assert(optionIndex === 1 || optionIndex === 2 || optionIndex === 3 || optionIndex === 4, 'Invalid option');

    if (optionIndex === 1) {
      poll.votes1 = poll.votes1 + 1;
    } else if (optionIndex === 2) {
      poll.votes2 = poll.votes2 + 1;
    } else if (optionIndex === 3) {
      poll.votes3 = poll.votes3 + 1;
    } else {
      poll.votes4 = poll.votes4 + 1;
    }

    this.polls(pollId).value = poll;
  }

  closePoll(pollId: uint64): void {
    const poll = this.polls(pollId).value;
    assert(this.txn.sender === poll.creator, 'Only poll creator can close');

    poll.isActive = false;
    this.polls(pollId).value = poll;
  }

  getPoll(pollId: uint64): PollData {
    return this.polls(pollId).value;
  }

  checkHasVoted(pollId: uint64, voter: Address): boolean {
    return this.hasVoted(itob(pollId) + voter).exists;
  }

  checkIsEnrolled(wallet: Address): boolean {
    return this.enrolledVoters(wallet).exists;
  }

  getEnrollmentWindow(): { start: uint64; end: uint64 } {
    return {
      start: this.enrollmentWindowStart.value,
      end: this.enrollmentWindowEnd.value,
    };
  }
}
