from django.db import models
from django.utils import timezone
import jdatetime

class PersianDateHelper:
    @staticmethod
    def to_jalali(dt):
        if dt:
            return jdatetime.date.fromgregorian(date=dt.date()).strftime('%Y/%m/%d')
        return ""

    @staticmethod
    def from_jalali(year, month, day):
        return timezone.make_aware(
            timezone.datetime(year, month, day), 
            timezone.get_current_timezone()
        )
