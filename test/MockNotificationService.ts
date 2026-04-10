import {NotificationService} from "@/NotificationService";

export class MockNotificationService implements NotificationService {
    public notifyCalledWith: number | undefined;

    notify(price: number): void {
        this.notifyCalledWith = price;
    }
}