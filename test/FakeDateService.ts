import {DateService} from "@/DateService";
export class FakeDateService implements DateService {
    constructor(private blackFriday:boolean) {

    }
    isBlackFriday(): boolean {
        return this.blackFriday;
    }
}