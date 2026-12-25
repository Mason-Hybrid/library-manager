package vn.edu.library.modules.catalog.domain;

public record ShelfLocation(String locationId, String branch, String room, String shelfCode, String pickupCounter) {
    public String describe() { return branch + " – " + room + " – giá " + shelfCode; }
}
